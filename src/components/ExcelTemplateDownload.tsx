"use client";

import * as XLSX from "xlsx";

export default function ExcelTemplateDownload() {
  const downloadTemplate = () => {
    const wb = XLSX.utils.book_new();

    // MANAGER sheet data
    const managerData = [
      ["Soft Opening", "26/02/2026", "", "", "", "", "", ""],
      [],
      ["Phase", "Task", "Owner", "Start", "End", "Duration (days)", "Networkday", "Note"],
      ["Khởi động", "Kick off Email", "NSO Lead", "30/08/2025", "30/08/2025", 1, 0, "Kick-off b4 min 6 months from SO"],
      ["Khởi động", "Preparing", "TA Team", "30/08/2025", "03/09/2025", 5, 3, ""],
      ["Khởi động", "Job Ads", "TA Team", "03/09/2025", "13/09/2025", 10, 8, ""],
      ["Interview", "Interview", "TA Team + OC", "14/09/2025", "16/09/2025", 3, 2, ""],
      ["Onboard", "Prepare for onboarding", "TA + OC + RGM", "16/09/2025", "16/10/2025", 30, 23, ""],
      ["Onboard", "Onboard ESM", "OC + RGM", "29/10/2025", "26/02/2026", "", "", "Onboard at latest"],
    ];

    // CREW sheet data
    const crewData = [
      ["Soft Opening", "26/02/2026", "", "", "", "", "", ""],
      [],
      ["Phase", "Task", "Owner", "Start", "End", "Duration (days)", "Networkday", "Note"],
      ["Khởi động", "Kick off Email", "NSO Lead", "28/11/2025", "28/11/2025", 1, 1, "Kick-off b4 3 months from SO for crew"],
      ["Khởi động", "Preparing", "TA Team", "28/11/2025", "02/12/2025", 5, 3, ""],
      ["Khởi động", "Job Ads", "TA Team", "02/12/2025", "12/12/2025", 10, 9, ""],
      ["Interview", "Interview Full-time (1st batch)", "NSO Lead + RGM", "13/12/2025", "15/12/2025", 3, 1, ""],
      ["Interview", "Interview Full-time (2nd batch if any)", "NSO Lead + RGM", "16/12/2025", "18/12/2025", 3, 3, ""],
      ["Onboard", "Preparing for onboarding", "NSO Lead + RGM", "19/12/2025", "24/12/2025", 5, 4, "PV max 3 đợt"],
      ["Onboard", "Onboard Full-time", "TA + NSO Lead + RGM", "27/01/2026", "27/01/2026", 1, 1, "Onboard at latest"],
      ["Khởi động", "Job Ads refresh (PT)", "TA Team", "27/01/2026", "02/02/2026", 7, 5, ""],
      ["Interview", "Interview Part-time", "NSO Lead + RGM", "03/02/2026", "07/02/2026", 5, 4, ""],
      ["Onboard", "Preparing for onboarding", "NSO Lead + RGM", "07/02/2026", "12/02/2026", 5, 4, ""],
      ["Onboard", "Onboard Part-time", "NSO Lead + RGM", "12/02/2026", "12/02/2026", 1, 1, "Onboard at latest"],
    ];

    // Instructions sheet
    const instructionsData = [
      ["Timeline Excel Template - Instructions"],
      [],
      ["How to use this template:"],
      ["1. Each sheet represents a category (e.g., MANAGER, CREW)"],
      ["2. Row 1 contains the Soft Opening date"],
      ["3. Row 3 contains the column headers"],
      ["4. Row 4 onwards contains the task data"],
      [],
      ["Column Descriptions:"],
      ["Phase", "The phase of the task (Khởi động, Interview, Onboard)"],
      ["Task", "Name/description of the task"],
      ["Owner", "Person or team responsible"],
      ["Start", "Start date (DD/MM/YYYY format)"],
      ["End", "End date (DD/MM/YYYY format)"],
      ["Duration (days)", "Total calendar days for the task"],
      ["Networkday", "Working days (excluding weekends)"],
      ["Note", "Additional notes or comments"],
      [],
      ["Tips:"],
      ["- You can add more sheets for additional categories"],
      ["- Use the Auto Calculate feature in the app to recalculate dates"],
      ["- Dates should be in DD/MM/YYYY format"],
      [],
      ["Abbreviations:"],
      ["NSO", "New Store Opening"],
      ["TA", "Talent Acquisition"],
      ["OC", "Operations"],
      ["RGM", "Restaurant General Manager"],
      ["ESM", "External Store Manager"],
      ["PT", "Part-time"],
      ["SO", "Soft Opening"],
      ["PV", "Phỏng vấn (Interview)"],
    ];

    // Create sheets
    const wsManager = XLSX.utils.aoa_to_sheet(managerData);
    const wsCrew = XLSX.utils.aoa_to_sheet(crewData);
    const wsInstructions = XLSX.utils.aoa_to_sheet(instructionsData);

    // Set column widths
    const colWidths = [
      { wch: 12 },  // Phase
      { wch: 35 },  // Task
      { wch: 20 },  // Owner
      { wch: 12 },  // Start
      { wch: 12 },  // End
      { wch: 15 },  // Duration
      { wch: 12 },  // Networkday
      { wch: 35 },  // Note
    ];
    wsManager["!cols"] = colWidths;
    wsCrew["!cols"] = colWidths;
    wsInstructions["!cols"] = [{ wch: 20 }, { wch: 50 }];

    // Add sheets to workbook
    XLSX.utils.book_append_sheet(wb, wsInstructions, "Instructions");
    XLSX.utils.book_append_sheet(wb, wsManager, "MANAGER");
    XLSX.utils.book_append_sheet(wb, wsCrew, "CREW");

    // Download
    XLSX.writeFile(wb, "soft-opening-timeline-template.xlsx");
  };

  return (
    <button
      onClick={downloadTemplate}
      className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition-all duration-200 hover:scale-105 inline-flex items-center gap-2"
    >
      📋 Download Excel Template
    </button>
  );
}
