"use client";

import { useCallback } from "react";
import * as XLSX from "xlsx";
import type { TimelineData, Task, Category } from "@/app/page";

interface ExcelUploaderProps {
  onDataLoaded: (data: TimelineData) => void;
}

const phaseColors: Record<string, string> = {
  "Khởi động": "#3B82F6",
  "Interview": "#10B981",
  "Onboard": "#EF4444",
};

const taskColors = [
  "#3B82F6", "#8B5CF6", "#F59E0B", "#10B981", "#EF4444", "#06B6D4",
  "#F97316", "#A855F7", "#EC4899", "#14B8A6", "#22C55E", "#6366F1",
];

export default function ExcelUploader({ onDataLoaded }: ExcelUploaderProps) {
  const processExcel = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        
        const categories: Category[] = [];
        let projectName = "Soft Opening Timeline";
        let softOpeningDate = "";

        console.log("Sheet names:", workbook.SheetNames);

        workbook.SheetNames.forEach((sheetName) => {
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 });
          
          console.log(`Sheet "${sheetName}" rows:`, jsonData.length);
          if (jsonData.length < 2) return;

          // Try to find soft opening date from first rows
          for (let i = 0; i < Math.min(3, jsonData.length); i++) {
            const row = jsonData[i] as unknown[];
            if (row) {
              for (let j = 0; j < row.length; j++) {
                const cell = row[j];
                if (typeof cell === "string" && cell.toLowerCase().includes("soft opening")) {
                  const nextCell = row[j + 1];
                  if (nextCell) {
                    softOpeningDate = formatDateValue(nextCell);
                  }
                }
              }
            }
          }

          // Find header row
          let headerRowIndex = -1;
          let headers: string[] = [];
          
          for (let i = 0; i < Math.min(10, jsonData.length); i++) {
            const row = jsonData[i] as unknown[];
            if (!row) continue;
            
            const rowStrings = row.map(c => String(c || "").toLowerCase().trim());
            const hasPhase = rowStrings.some(c => c.includes("phase"));
            const hasTask = rowStrings.some(c => c === "task" || c.includes("task"));
            
            if (hasPhase || hasTask) {
              headerRowIndex = i;
              headers = rowStrings;
              console.log("Found header at row", i, ":", headers);
              break;
            }
          }

          if (headerRowIndex === -1) {
            console.log("No header found, using default column mapping");
            // Assume standard format: Phase, Task, Owner, Start, End, Duration, Networkday, Note
            headerRowIndex = 2; // Skip first 2 rows (soft opening + empty)
            headers = ["phase", "task", "owner", "start", "end", "duration (days)", "networkday", "note"];
          }

          // Map column indices
          const colMap = {
            phase: Math.max(0, headers.findIndex((h) => h.includes("phase"))),
            task: Math.max(1, headers.findIndex((h) => h === "task" || (h.includes("task") && !h.includes("duration")))),
            owner: headers.findIndex((h) => h.includes("owner")),
            start: headers.findIndex((h) => h.includes("start")),
            end: headers.findIndex((h) => h.includes("end")),
            duration: headers.findIndex((h) => h.includes("duration")),
            networkday: headers.findIndex((h) => h.includes("network") || h.includes("workday")),
            note: headers.findIndex((h) => h.includes("note")),
          };

          // Default positions if not found
          if (colMap.owner < 0) colMap.owner = 2;
          if (colMap.start < 0) colMap.start = 3;
          if (colMap.end < 0) colMap.end = 4;
          if (colMap.duration < 0) colMap.duration = 5;
          if (colMap.networkday < 0) colMap.networkday = 6;
          if (colMap.note < 0) colMap.note = 7;

          console.log("Column mapping:", colMap);

          const tasks: Task[] = [];
          let colorIndex = 0;

          for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
            const row = jsonData[i] as unknown[];
            if (!row || row.length === 0) continue;
            if (row.every((cell) => cell === undefined || cell === null || cell === "")) continue;

            const phase = colMap.phase >= 0 && row[colMap.phase] ? String(row[colMap.phase]).trim() : "";
            const taskName = colMap.task >= 0 && row[colMap.task] ? String(row[colMap.task]).trim() : "";
            
            // Skip if no task name
            if (!taskName) continue;

            const task: Task = {
              id: `t${sheetName}-${i}-${Date.now()}`,
              phase: phase || "Khởi động",
              task: taskName,
              owner: row[colMap.owner] ? String(row[colMap.owner]).trim() : "",
              start: formatDateValue(row[colMap.start]),
              end: formatDateValue(row[colMap.end]),
              durationDays: row[colMap.duration] ? Number(row[colMap.duration]) || null : null,
              networkday: row[colMap.networkday] ? Number(row[colMap.networkday]) || null : null,
              note: row[colMap.note] ? String(row[colMap.note]).trim() : "",
              color: phaseColors[phase] || taskColors[colorIndex % taskColors.length],
            };

            tasks.push(task);
            colorIndex++;
          }

          console.log(`Sheet "${sheetName}" tasks:`, tasks.length);

          if (tasks.length > 0) {
            categories.push({ name: sheetName, tasks });
          }
        });

        console.log("Total categories:", categories.length);

        if (categories.length === 0) {
          alert("No valid data found in Excel file. Please check the format:\n- Row 1: 'Soft Opening' with date\n- Row 3: Headers (Phase, Task, Owner, Start, End, Duration, Networkday, Note)\n- Row 4+: Data");
          return;
        }

        const result: TimelineData = {
          projectName,
          softOpeningDate: softOpeningDate || new Date().toLocaleDateString("en-GB"),
          categories,
        };

        console.log("Result:", result);
        onDataLoaded(result);
      } catch (error) {
        console.error("Excel parsing error:", error);
        alert("Error parsing Excel file: " + (error as Error).message);
      }
    };
    reader.readAsArrayBuffer(file);
  }, [onDataLoaded]);

  return (
    <label className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg transition cursor-pointer inline-flex items-center gap-2">
      📊 Upload Excel
      <input
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            console.log("Processing file:", file.name);
            processExcel(file);
          }
          e.target.value = "";
        }}
      />
    </label>
  );
}

function formatDateValue(val: unknown): string {
  if (!val) return "";
  if (typeof val === "number") {
    // Excel date serial number
    try {
      const date = XLSX.SSF.parse_date_code(val);
      if (date) {
        return `${String(date.d).padStart(2, "0")}/${String(date.m).padStart(2, "0")}/${date.y}`;
      }
    } catch {
      return String(val);
    }
  }
  return String(val).trim();
}
