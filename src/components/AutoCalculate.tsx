"use client";

import { useState, useCallback, useMemo } from "react";
import type { TimelineData, Task, Category } from "@/app/page";

interface AutoCalculateProps {
  data: TimelineData;
  onCalculate: (newData: TimelineData) => void;
}

// Vietnam Public Holidays (fixed dates - lunar dates need yearly adjustment)
const DEFAULT_HOLIDAYS_2025: string[] = [
  "01/01/2025", // New Year
  "28/01/2025", // Lunar New Year (Tết) - varies each year
  "29/01/2025", // Tết
  "30/01/2025", // Tết
  "31/01/2025", // Tết
  "01/02/2025", // Tết
  "02/02/2025", // Tết (weekend makeup)
  "03/02/2025", // Tết (weekend makeup)
  "08/04/2025", // Hung Kings' Day (varies)
  "30/04/2025", // Reunification Day
  "01/05/2025", // Labor Day
  "02/09/2025", // National Day
  "03/09/2025", // National Day (extra)
];

const DEFAULT_HOLIDAYS_2026: string[] = [
  "01/01/2026", // New Year
  "16/02/2026", // Lunar New Year (Tết) - varies each year
  "17/02/2026", // Tết
  "18/02/2026", // Tết
  "19/02/2026", // Tết
  "20/02/2026", // Tết
  "21/02/2026", // Tết (weekend makeup)
  "22/02/2026", // Tết (weekend makeup)
  "26/04/2026", // Hung Kings' Day (varies)
  "30/04/2026", // Reunification Day
  "01/05/2026", // Labor Day
  "02/09/2026", // National Day
  "03/09/2026", // National Day (extra)
];

// Parse DD/MM/YYYY to Date
function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split("/");
  if (parts.length === 3) {
    const day = parseInt(parts[0]);
    const month = parseInt(parts[1]) - 1;
    const year = parseInt(parts[2]);
    return new Date(year, month, day);
  }
  return null;
}

// Format Date to DD/MM/YYYY
function formatDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

// Check if date is a holiday
function isHoliday(date: Date, holidays: Set<string>): boolean {
  return holidays.has(formatDate(date));
}

// Check if date is weekend
function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

// Subtract working days (skip weekends and holidays)
function subtractWorkingDays(
  date: Date,
  days: number,
  skipWeekends: boolean,
  skipHolidays: boolean,
  holidays: Set<string>
): Date {
  const result = new Date(date);
  let remaining = days;

  while (remaining > 0) {
    result.setDate(result.getDate() - 1);
    const isOff =
      (skipWeekends && isWeekend(result)) ||
      (skipHolidays && isHoliday(result, holidays));
    if (!isOff) {
      remaining--;
    }
  }

  return result;
}

// Calculate working days between two dates
function calculateWorkingDays(
  start: Date,
  end: Date,
  skipWeekends: boolean,
  skipHolidays: boolean,
  holidays: Set<string>
): number {
  let count = 0;
  const current = new Date(start);

  while (current <= end) {
    const isOff =
      (skipWeekends && isWeekend(current)) ||
      (skipHolidays && isHoliday(current, holidays));
    if (!isOff) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
}

export default function AutoCalculate({ data, onCalculate }: AutoCalculateProps) {
  const [softOpeningInput, setSoftOpeningInput] = useState(data.softOpeningDate);
  const [skipWeekends, setSkipWeekends] = useState(true);
  const [skipHolidays, setSkipHolidays] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showHolidayEditor, setShowHolidayEditor] = useState(false);
  const [holidays, setHolidays] = useState<string[]>([
    ...DEFAULT_HOLIDAYS_2025,
    ...DEFAULT_HOLIDAYS_2026,
  ]);
  const [newHoliday, setNewHoliday] = useState("");

  const holidaySet = useMemo(() => new Set(holidays), [holidays]);

  const addHoliday = useCallback(() => {
    if (newHoliday && parseDate(newHoliday) && !holidays.includes(newHoliday)) {
      setHolidays((prev) => [...prev, newHoliday].sort((a, b) => {
        const dateA = parseDate(a);
        const dateB = parseDate(b);
        return (dateA?.getTime() || 0) - (dateB?.getTime() || 0);
      }));
      setNewHoliday("");
    }
  }, [newHoliday, holidays]);

  const removeHoliday = useCallback((holiday: string) => {
    setHolidays((prev) => prev.filter((h) => h !== holiday));
  }, []);

  const handleCalculate = useCallback(() => {
    const softOpeningDate = parseDate(softOpeningInput);
    if (!softOpeningDate) {
      alert("Please enter a valid Soft Opening date (DD/MM/YYYY)");
      return;
    }

    setIsCalculating(true);

    const newCategories: Category[] = data.categories.map((category) => {
      // Group tasks by phase while preserving original order
      const phases = ["Onboard", "Interview", "Khởi động"];
      const tasksByPhase: Record<string, Task[]> = {};

      category.tasks.forEach((task) => {
        const phase = task.phase || "Other";
        if (!tasksByPhase[phase]) tasksByPhase[phase] = [];
        tasksByPhase[phase].push({ ...task }); // Clone task
      });

      // Calculate dates working backwards from Soft Opening
      let currentEndDate = new Date(softOpeningDate);
      const calculatedTasks: Map<string, Task> = new Map();

      // Process phases in order: Onboard first (closest to SO), then Interview, then Khởi động
      phases.forEach((phase) => {
        const phaseTasks = tasksByPhase[phase] || [];
        
        // Process tasks in reverse order within phase (last task ends at currentEndDate)
        for (let i = phaseTasks.length - 1; i >= 0; i--) {
          const task = phaseTasks[i];
          const duration = task.durationDays || 1;
          
          // End date is current position
          const endDate = new Date(currentEndDate);
          
          // Calculate start date by subtracting CALENDAR days (not working days)
          const startDate = new Date(endDate);
          startDate.setDate(startDate.getDate() - (duration - 1));
          
          // Calculate actual working days between start and end
          const networkday = calculateWorkingDays(
            startDate,
            endDate,
            skipWeekends,
            skipHolidays,
            holidaySet
          );

          calculatedTasks.set(task.id, {
            ...task,
            start: formatDate(startDate),
            end: formatDate(endDate),
            networkday: networkday,
          });

          // Move currentEndDate to day before this task's start (calendar day)
          currentEndDate = new Date(startDate);
          currentEndDate.setDate(currentEndDate.getDate() - 1);
        }
      });

      // Handle tasks in phases not in our list
      Object.entries(tasksByPhase).forEach(([phase, tasks]) => {
        if (!phases.includes(phase)) {
          tasks.forEach((task) => {
            if (!calculatedTasks.has(task.id)) {
              calculatedTasks.set(task.id, task);
            }
          });
        }
      });

      // Return tasks in original order with updated dates
      const orderedTasks = category.tasks.map((originalTask) => {
        return calculatedTasks.get(originalTask.id) || originalTask;
      });

      return { ...category, tasks: orderedTasks };
    });

    const newData: TimelineData = {
      ...data,
      softOpeningDate: softOpeningInput,
      categories: newCategories,
    };

    setTimeout(() => {
      onCalculate(newData);
      setIsCalculating(false);
      setShowModal(false);
    }, 300);
  }, [data, softOpeningInput, skipWeekends, skipHolidays, holidaySet, onCalculate]);

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg transition-all duration-200 hover:scale-105"
      >
        🧮 Auto Calculate Dates
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-4">Auto Calculate Dates</h3>

            <p className="text-slate-400 text-sm mb-4">
              Calculate Start and End dates for all tasks based on the Soft Opening date.
            </p>

            <div className="space-y-4">
              {/* Soft Opening Date */}
              <div>
                <label className="block text-slate-300 text-sm mb-2">Soft Opening Date</label>
                <input
                  type="text"
                  value={softOpeningInput}
                  onChange={(e) => setSoftOpeningInput(e.target.value)}
                  placeholder="DD/MM/YYYY"
                  className="w-full bg-slate-700 text-white px-4 py-2 rounded-lg border border-slate-600 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Options */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="skipWeekends"
                    checked={skipWeekends}
                    onChange={(e) => setSkipWeekends(e.target.checked)}
                    className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-blue-600"
                  />
                  <label htmlFor="skipWeekends" className="text-slate-300 text-sm">
                    Skip weekends (Saturday, Sunday)
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="skipHolidays"
                    checked={skipHolidays}
                    onChange={(e) => setSkipHolidays(e.target.checked)}
                    className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-blue-600"
                  />
                  <label htmlFor="skipHolidays" className="text-slate-300 text-sm">
                    Skip Vietnam public holidays ({holidays.length} days)
                  </label>
                </div>
              </div>

              {/* Holiday Editor Toggle */}
              <button
                onClick={() => setShowHolidayEditor(!showHolidayEditor)}
                className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
              >
                {showHolidayEditor ? "▼" : "▶"} Edit Holidays
              </button>

              {/* Holiday Editor */}
              {showHolidayEditor && (
                <div className="bg-slate-700/50 rounded-lg p-4 space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newHoliday}
                      onChange={(e) => setNewHoliday(e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="flex-1 bg-slate-600 text-white px-3 py-2 rounded-lg text-sm border border-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      onClick={addHoliday}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                    >
                      Add
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {holidays.map((holiday) => (
                      <div
                        key={holiday}
                        className="flex items-center justify-between bg-slate-600/50 px-3 py-1.5 rounded text-sm"
                      >
                        <span className="text-slate-300">{holiday}</span>
                        <button
                          onClick={() => removeHoliday(holiday)}
                          className="text-red-400 hover:text-red-300 px-2"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setHolidays([...DEFAULT_HOLIDAYS_2025, ...DEFAULT_HOLIDAYS_2026])}
                      className="text-xs text-slate-400 hover:text-slate-300"
                    >
                      Reset to default
                    </button>
                  </div>
                </div>
              )}

              {/* Info */}
              <div className="bg-slate-700/50 rounded-lg p-3 text-sm text-slate-400">
                <p className="font-medium text-slate-300 mb-1">How it works:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Starts from Soft Opening date</li>
                  <li>Works backwards: Onboard → Interview → Khởi động</li>
                  <li>Uses task duration to calculate dates</li>
                  <li>Skips weekends and holidays if enabled</li>
                </ul>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 bg-slate-600 hover:bg-slate-500 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCalculate}
                disabled={isCalculating}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2"
              >
                {isCalculating ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Calculating...
                  </>
                ) : (
                  "Calculate"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
