"use client";

import { useState, Suspense, useCallback, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import softOpeningData from "@/data/soft-opening-timeline.json";

const STORAGE_KEY = "leadtime-timeline-data";

const PDFDownloadButton = dynamic(() => import("@/components/PDFDownloadButton"), {
  ssr: false,
  loading: () => <button className="bg-gray-400 text-white px-6 py-3 rounded-lg">Loading...</button>,
});

const ExcelUploader = dynamic(() => import("@/components/ExcelUploader"), { ssr: false });
const ExcelTemplateDownload = dynamic(() => import("@/components/ExcelTemplateDownload"), { ssr: false });
const MermaidDiagram = dynamic(() => import("@/components/MermaidDiagram"), { ssr: false });
const TasksTable = dynamic(() => import("@/components/TasksTable"), { ssr: false });
const AutoCalculate = dynamic(() => import("@/components/AutoCalculate"), { ssr: false });

// Store original data for reset
const originalData = JSON.parse(JSON.stringify(softOpeningData)) as TimelineData;

// Load data from localStorage or use default
function loadSavedData(): TimelineData {
  if (typeof window === "undefined") return originalData;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved) as TimelineData;
    }
  } catch (e) {
    console.error("Failed to load saved data:", e);
  }
  return originalData;
}

export interface Task {
  id: string;
  phase: string;
  task: string;
  owner: string;
  start: string;
  end: string;
  durationDays: number | null;
  networkday: number | null;
  note: string;
  color: string;
}

export interface Category {
  name: string;
  tasks: Task[];
}

export interface TimelineData {
  projectName: string;
  softOpeningDate: string;
  categories: Category[];
}

function HomeContent() {
  const [data, setData] = useState<TimelineData>(() => loadSavedData());
  const [activeCategory, setActiveCategory] = useState<string>(data.categories[0]?.name || "");
  const [showDiagram, setShowDiagram] = useState(true);
  const [shareUrl, setShareUrl] = useState<string>("");
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [dataKey, setDataKey] = useState(0);
  const [imageMap, setImageMap] = useState<Record<string, string>>({});

  // Save to localStorage whenever data changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Failed to save data:", e);
    }
  }, [data]);

  const showNotification = useCallback((message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const handleImageReady = useCallback((imageDataUrl: string, category: string) => {
    setImageMap((prev) => ({ ...prev, [category]: imageDataUrl }));
  }, []);

  const handleAutoCalculate = useCallback((newData: TimelineData) => {
    setData(newData);
    setImageMap({});
    setDataKey((k) => k + 1);
    showNotification("✅ Dates calculated successfully!");
  }, [showNotification]);

  const handleDataLoaded = useCallback((newData: TimelineData) => {
    setData(newData);
    setImageMap({});
    setDataKey((k) => k + 1);
    if (newData.categories[0]) {
      setActiveCategory(newData.categories[0].name);
    }
    const totalTasks = newData.categories.reduce((sum, cat) => sum + cat.tasks.length, 0);
    showNotification(`✅ Loaded ${newData.categories.length} categories with ${totalTasks} tasks`);
  }, [showNotification]);

  const generateShareUrl = useCallback(() => {
    const encoded = btoa(JSON.stringify(data));
    const url = `${window.location.origin}?data=${encoded}`;
    setShareUrl(url);
    navigator.clipboard.writeText(url);
    showNotification("🔗 URL copied to clipboard!");
  }, [data, showNotification]);

  const updateTask = useCallback((categoryName: string, taskId: string, field: keyof Task, value: string | number | null) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.name === categoryName
          ? { ...cat, tasks: cat.tasks.map((t) => (t.id === taskId ? { ...t, [field]: value } : t)) }
          : cat
      ),
    }));
  }, []);

  const addTask = useCallback((categoryName: string) => {
    const newTask: Task = {
      id: `new-${Date.now()}`,
      phase: "Khởi động",
      task: "New Task",
      owner: "",
      start: "",
      end: "",
      durationDays: 1,
      networkday: 1,
      note: "",
      color: "#6B7280",
    };
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.name === categoryName ? { ...cat, tasks: [...cat.tasks, newTask] } : cat
      ),
    }));
  }, []);

  const removeTask = useCallback((categoryName: string, taskId: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.name === categoryName ? { ...cat, tasks: cat.tasks.filter((t) => t.id !== taskId) } : cat
      ),
    }));
  }, []);

  const activeData = useMemo(() => 
    data.categories.find((c) => c.name === activeCategory),
    [data.categories, activeCategory]
  );

  const totalDays = useMemo(() => 
    activeData?.tasks.reduce((sum, t) => sum + (t.durationDays || 0), 0) || 0,
    [activeData]
  );

  const handleUpdateTask = useCallback(
    (taskId: string, field: keyof Task, value: string | number | null) => {
      updateTask(activeCategory, taskId, field, value);
    },
    [activeCategory, updateTask]
  );

  const handleAddTask = useCallback(() => {
    addTask(activeCategory);
  }, [activeCategory, addTask]);

  const handleRemoveTask = useCallback(
    (taskId: string) => {
      removeTask(activeCategory, taskId);
    },
    [activeCategory, removeTask]
  );

  const handleExportJson = useCallback(() => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "timeline-data.json";
    a.click();
    showNotification("📥 JSON exported!");
  }, [data, showNotification]);

  const handleImportJson = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target?.result as string);
          handleDataLoaded(imported);
        } catch {
          showNotification("Invalid JSON file", "error");
        }
      };
      reader.readAsText(file);
    }
    e.target.value = "";
  }, [handleDataLoaded, showNotification]);

  const handleReset = useCallback(() => {
    if (confirm("Reset all data to original? This will discard all changes.")) {
      const resetData = JSON.parse(JSON.stringify(originalData));
      setData(resetData);
      setImageMap({});
      setDataKey((k) => k + 1);
      setActiveCategory(originalData.categories[0]?.name || "");
      localStorage.removeItem(STORAGE_KEY);
      showNotification("🔄 Data reset to original!");
    }
  }, [showNotification]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4 md:p-8">
      {/* Notification Toast */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg animate-fade-in ${
            notification.type === "success" ? "bg-green-600" : "bg-red-600"
          } text-white`}
        >
          {notification.message}
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 text-center">
          {data.projectName}
        </h1>
        <p className="text-slate-400 text-center mb-6">Soft Opening: {data.softOpeningDate}</p>

        {/* Category Tabs */}
        <div className="flex gap-2 mb-6 justify-center flex-wrap">
          {data.categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => setActiveCategory(cat.name)}
              className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${
                activeCategory === cat.name
                  ? "bg-blue-600 text-white scale-105"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
            >
              {cat.name} ({cat.tasks.length})
            </button>
          ))}
          <button
            onClick={() => setShowDiagram(!showDiagram)}
            className={`px-4 py-3 rounded-lg font-semibold transition-all duration-200 ${
              showDiagram ? "bg-purple-600 text-white" : "bg-slate-700 text-slate-300"
            }`}
          >
            📊 {showDiagram ? "Hide" : "Show"} Timeline
          </button>
        </div>

        {/* Mermaid Timeline Diagram */}
        {showDiagram && (
          <MermaidDiagram
            key={`diagram-${dataKey}`}
            data={data}
            activeCategory={activeCategory}
            onImageReady={handleImageReady}
          />
        )}

        {/* Timeline Bar */}
        {activeData && totalDays > 0 && (
          <div className="bg-slate-800 rounded-xl p-6 mb-6 transition-all duration-200">
            <h2 className="text-xl font-semibold text-white mb-4">
              Timeline Overview - {totalDays} days total
            </h2>
            <div className="flex rounded-lg overflow-hidden h-10">
              {activeData.tasks
                .filter((t) => t.durationDays)
                .map((task) => (
                  <div
                    key={task.id}
                    style={{
                      backgroundColor: task.color,
                      width: `${((task.durationDays || 0) / totalDays) * 100}%`,
                    }}
                    className="flex items-center justify-center text-white text-xs font-medium truncate px-1 transition-all duration-300"
                    title={`${task.task}: ${task.durationDays} days`}
                  >
                    {task.durationDays}d
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Tasks Table */}
        {activeData && (
          <TasksTable
            key={activeCategory}
            tasks={activeData.tasks}
            categoryName={activeCategory}
            onUpdateTask={handleUpdateTask}
            onAddTask={handleAddTask}
            onRemoveTask={handleRemoveTask}
          />
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-4 justify-center">
          <PDFDownloadButton data={data} imageMap={imageMap} />
          <AutoCalculate data={data} onCalculate={handleAutoCalculate} />
          <ExcelUploader onDataLoaded={handleDataLoaded} />
          <ExcelTemplateDownload />
          {/* <button
            onClick={generateShareUrl}
            className="bg-slate-600 hover:bg-slate-500 text-white px-6 py-3 rounded-lg transition-colors"
          >
            🔗 Copy Share URL
          </button> */}
          {/* <button
            onClick={handleExportJson}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg transition-colors"
          >
            📥 Export JSON
          </button> */}
          {/* <label className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-lg transition-colors cursor-pointer">
            📤 Import JSON
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImportJson}
            />
          </label> */}
          <button
            onClick={handleReset}
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition-colors"
          >
            🔄 Reset Data
          </button>
        </div>
        {shareUrl && (
          <p className="text-green-400 text-sm mt-4 text-center">URL copied to clipboard!</p>
        )}
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
          Loading...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
