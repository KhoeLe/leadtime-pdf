"use client";

import { memo, useCallback, useState, useEffect, useRef } from "react";
import type { Task } from "@/app/page";

interface TasksTableProps {
  tasks: Task[];
  categoryName: string;
  onUpdateTask: (taskId: string, field: keyof Task, value: string | number | null) => void;
  onAddTask: () => void;
  onRemoveTask: (taskId: string) => void;
}

const TaskRow = memo(function TaskRow({
  task,
  isNew,
  onUpdate,
  onRemove,
}: {
  task: Task;
  isNew?: boolean;
  onUpdate: (field: keyof Task, value: string | number | null) => void;
  onRemove: () => void;
}) {
  const [isVisible, setIsVisible] = useState(!isNew);
  const rowRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    if (isNew) {
      // Trigger animation after mount
      requestAnimationFrame(() => {
        setIsVisible(true);
        // Scroll to new row
        rowRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  }, [isNew]);

  return (
    <tr
      ref={rowRef}
      className={`border-b border-slate-700 hover:bg-slate-700/50 transition-all duration-300 ease-out ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
      }`}
    >
      <td className="p-2">
        <input
          type="color"
          value={task.color}
          onChange={(e) => onUpdate("color", e.target.value)}
          className="w-6 h-6 rounded cursor-pointer"
        />
      </td>
      <td className="p-2">
        <select
          value={task.phase}
          onChange={(e) => onUpdate("phase", e.target.value)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-24 transition-colors focus:ring-2 focus:ring-blue-500"
        >
          <option>Khởi động</option>
          <option>Interview</option>
          <option>Onboard</option>
        </select>
      </td>
      <td className="p-2">
        <input
          type="text"
          value={task.task}
          onChange={(e) => onUpdate("task", e.target.value)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-full min-w-32 transition-colors focus:ring-2 focus:ring-blue-500"
        />
      </td>
      <td className="p-2">
        <input
          type="text"
          value={task.owner}
          onChange={(e) => onUpdate("owner", e.target.value)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-full min-w-28 transition-colors focus:ring-2 focus:ring-blue-500"
        />
      </td>
      <td className="p-2">
        <input
          type="text"
          value={task.start}
          onChange={(e) => onUpdate("start", e.target.value)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-24 transition-colors focus:ring-2 focus:ring-blue-500"
          placeholder="DD/MM/YYYY"
        />
      </td>
      <td className="p-2">
        <input
          type="text"
          value={task.end}
          onChange={(e) => onUpdate("end", e.target.value)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-24 transition-colors focus:ring-2 focus:ring-blue-500"
          placeholder="DD/MM/YYYY"
        />
      </td>
      <td className="p-2 text-center">
        <input
          type="number"
          value={task.durationDays ?? ""}
          onChange={(e) => onUpdate("durationDays", e.target.value ? parseInt(e.target.value) : null)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-14 text-center transition-colors focus:ring-2 focus:ring-blue-500"
        />
      </td>
      <td className="p-2 text-center">
        <input
          type="number"
          value={task.networkday ?? ""}
          onChange={(e) => onUpdate("networkday", e.target.value ? parseInt(e.target.value) : null)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-14 text-center transition-colors focus:ring-2 focus:ring-blue-500"
        />
      </td>
      <td className="p-2">
        <input
          type="text"
          value={task.note}
          onChange={(e) => onUpdate("note", e.target.value)}
          className="bg-slate-600 text-white px-2 py-1 rounded text-xs w-full min-w-32 transition-colors focus:ring-2 focus:ring-blue-500"
        />
      </td>
      <td className="p-2">
        <button
          onClick={onRemove}
          className="text-red-400 hover:text-red-300 hover:bg-red-900/30 rounded p-1 transition-all duration-200"
        >
          ✕
        </button>
      </td>
    </tr>
  );
});

function TasksTableInner({ tasks, categoryName, onUpdateTask, onAddTask, onRemoveTask }: TasksTableProps) {
  const [newTaskIds, setNewTaskIds] = useState<Set<string>>(new Set());
  const [isAdding, setIsAdding] = useState(false);
  const prevTasksRef = useRef<Task[]>(tasks);

  // Track newly added tasks
  useEffect(() => {
    const prevIds = new Set(prevTasksRef.current.map((t) => t.id));
    const newIds = tasks.filter((t) => !prevIds.has(t.id)).map((t) => t.id);
    
    if (newIds.length > 0) {
      setNewTaskIds((prev) => new Set([...prev, ...newIds]));
      // Clear new status after animation
      setTimeout(() => {
        setNewTaskIds((prev) => {
          const next = new Set(prev);
          newIds.forEach((id) => next.delete(id));
          return next;
        });
      }, 500);
    }
    
    prevTasksRef.current = tasks;
    setIsAdding(false);
  }, [tasks]);

  const handleAdd = useCallback(() => {
    setIsAdding(true);
    onAddTask();
  }, [onAddTask]);

  const handleUpdate = useCallback(
    (taskId: string, field: keyof Task, value: string | number | null) => {
      onUpdateTask(taskId, field, value);
    },
    [onUpdateTask]
  );

  const handleRemove = useCallback(
    (taskId: string) => {
      onRemoveTask(taskId);
    },
    [onRemoveTask]
  );

  return (
    <div className="bg-slate-800 rounded-xl p-4 md:p-6 mb-6 overflow-x-auto transition-all duration-300">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-white">
          {categoryName} Tasks ({tasks.length})
        </h2>
        <button
          onClick={handleAdd}
          disabled={isAdding}
          className={`bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 ${
            isAdding ? "opacity-70 scale-95" : "hover:scale-105"
          }`}
        >
          {isAdding ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              Adding...
            </>
          ) : (
            "+ Add Task"
          )}
        </button>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-slate-400 border-b border-slate-700">
            <th className="text-left p-2 w-8"></th>
            <th className="text-left p-2">Phase</th>
            <th className="text-left p-2">Task</th>
            <th className="text-left p-2">Owner</th>
            <th className="text-left p-2">Start</th>
            <th className="text-left p-2">End</th>
            <th className="text-center p-2">Days</th>
            <th className="text-center p-2">Workdays</th>
            <th className="text-left p-2">Note</th>
            <th className="p-2 w-10"></th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              isNew={newTaskIds.has(task.id)}
              onUpdate={(field, value) => handleUpdate(task.id, field, value)}
              onRemove={() => handleRemove(task.id)}
            />
          ))}
        </tbody>
      </table>
      {tasks.length === 0 && (
        <div className="text-center py-8 text-slate-400">
          No tasks yet. Click "+ Add Task" to create one.
        </div>
      )}
    </div>
  );
}

const TasksTable = memo(TasksTableInner);
export default TasksTable;
