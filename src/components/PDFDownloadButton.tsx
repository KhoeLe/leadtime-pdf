"use client";

import { useState, useCallback } from "react";
import { Document, Page, Text, View, StyleSheet, Image, pdf } from "@react-pdf/renderer";
import type { TimelineData, Task } from "@/app/page";

const styles = StyleSheet.create({
  page: { padding: 30, backgroundColor: "#ffffff", fontSize: 9 },
  header: { marginBottom: 15, textAlign: "center" },
  title: { fontSize: 18, fontWeight: "bold", color: "#1e293b", marginBottom: 4 },
  subtitle: { fontSize: 10, color: "#64748b" },
  section: { marginBottom: 15 },
  sectionTitle: { fontSize: 12, fontWeight: "bold", color: "#334155", marginBottom: 8, borderBottomWidth: 1, borderBottomColor: "#e2e8f0", paddingBottom: 4 },
  diagramContainer: { alignItems: "center", marginBottom: 10 },
  diagramImage: { maxWidth: "100%", maxHeight: 350 },
  table: { marginTop: 5 },
  tableHeader: { flexDirection: "row", backgroundColor: "#f1f5f9", padding: 6, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  tableHeaderCell: { fontSize: 8, fontWeight: "bold", color: "#334155" },
  tableRow: { flexDirection: "row", padding: 6, borderBottomWidth: 1, borderBottomColor: "#e2e8f0" },
  tableRowAlt: { flexDirection: "row", padding: 6, borderBottomWidth: 1, borderBottomColor: "#e2e8f0", backgroundColor: "#f8fafc" },
  tableCell: { fontSize: 8, color: "#475569" },
  col0: { width: "3%" },
  col2: { width: "22%" },
  col3: { width: "15%" },
  col4: { width: "10%" },
  col5: { width: "10%" },
  col6: { width: "6%", textAlign: "center" },
  col7: { width: "6%", textAlign: "center" },
  col8: { width: "18%" },
  colorDot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
  summaryBox: { backgroundColor: "#f8fafc", padding: 15, borderRadius: 6, marginTop: 10, flexDirection: "row", justifyContent: "space-around" },
  summaryItem: { alignItems: "center" },
  summaryNumber: { fontSize: 20, fontWeight: "bold", color: "#3b82f6" },
  summaryLabel: { fontSize: 8, color: "#64748b", marginTop: 2 },
  footer: { position: "absolute", bottom: 20, left: 30, right: 30, textAlign: "center", fontSize: 7, color: "#94a3b8" },
  phaseName: { fontSize: 9, fontWeight: "bold", color: "#ffffff", marginBottom: 4, padding: 6, borderRadius: 4 },
  noImage: { padding: 20, backgroundColor: "#f1f5f9", borderRadius: 4, textAlign: "center" },
  noImageText: { fontSize: 10, color: "#64748b" },
});

const phaseColors: Record<string, string> = {
  "Khởi động": "#3B82F6",
  "Interview": "#10B981",
  "Onboard": "#EF4444",
  "Other": "#6B7280",
};

interface PDFProps {
  data: TimelineData;
  imageMap: Record<string, string>;
}

const TimelinePDF = ({ data, imageMap }: PDFProps) => (
  <Document>
    {data.categories.map((category) => {
      const totalDays = category.tasks.reduce((sum, t) => sum + (t.durationDays || 0), 0);
      const totalWorkdays = category.tasks.reduce((sum, t) => sum + (t.networkday || 0), 0);
      const imageDataUrl = imageMap[category.name];
      
      const tasksByPhase: Record<string, Task[]> = {};
      category.tasks.forEach((task) => {
        const phase = task.phase || "Other";
        if (!tasksByPhase[phase]) tasksByPhase[phase] = [];
        tasksByPhase[phase].push(task);
      });

      return (
        <Page key={category.name} size="A4" orientation="landscape" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.title}>{data.projectName} - {category.name}</Text>
            <Text style={styles.subtitle}>Soft Opening: {data.softOpeningDate}</Text>
          </View>

          {/* Timeline Diagram Image */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Timeline Diagram</Text>
            {imageDataUrl ? (
              <View style={styles.diagramContainer}>
                <Image src={imageDataUrl} style={styles.diagramImage} />
              </View>
            ) : (
              <View style={styles.noImage}>
                <Text style={styles.noImageText}>Timeline diagram not available. Please view the "{category.name}" tab in the app first to generate the diagram.</Text>
              </View>
            )}
          </View>

          {/* Summary */}
          <View style={styles.summaryBox}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>{category.tasks.length}</Text>
              <Text style={styles.summaryLabel}>Total Tasks</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>{totalDays}</Text>
              <Text style={styles.summaryLabel}>Total Days</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>{totalWorkdays}</Text>
              <Text style={styles.summaryLabel}>Total Workdays</Text>
            </View>
          </View>

          <Text style={styles.footer}>{data.projectName} • {category.name} Timeline • Generated {new Date().toLocaleDateString()}</Text>
        </Page>
      );
    })}

    {/* Detailed Table Pages */}
    {data.categories.map((category) => {
      const tasksByPhase: Record<string, Task[]> = {};
      category.tasks.forEach((task) => {
        const phase = task.phase || "Other";
        if (!tasksByPhase[phase]) tasksByPhase[phase] = [];
        tasksByPhase[phase].push(task);
      });

      return (
        <Page key={`${category.name}-details`} size="A4" orientation="landscape" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.title}>{data.projectName} - {category.name} (Details)</Text>
            <Text style={styles.subtitle}>Task Breakdown by Phase</Text>
          </View>

          <View style={styles.section}>
            {Object.entries(tasksByPhase).map(([phase, phaseTasks]) => (
              <View key={phase} style={{ marginBottom: 15 }}>
                <Text style={[styles.phaseName, { backgroundColor: phaseColors[phase] || "#6B7280" }]}>
                  {phase} ({phaseTasks.length} tasks)
                </Text>
                <View style={styles.table}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.tableHeaderCell, styles.col0]}></Text>
                    <Text style={[styles.tableHeaderCell, styles.col2]}>Task</Text>
                    <Text style={[styles.tableHeaderCell, styles.col3]}>Owner</Text>
                    <Text style={[styles.tableHeaderCell, styles.col4]}>Start</Text>
                    <Text style={[styles.tableHeaderCell, styles.col5]}>End</Text>
                    <Text style={[styles.tableHeaderCell, styles.col6]}>Days</Text>
                    <Text style={[styles.tableHeaderCell, styles.col7]}>Work</Text>
                    <Text style={[styles.tableHeaderCell, styles.col8]}>Note</Text>
                  </View>
                  {phaseTasks.map((task: Task, idx: number) => (
                    <View key={task.id} style={idx % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
                      <View style={[styles.col0, { flexDirection: "row", alignItems: "center" }]}>
                        <View style={[styles.colorDot, { backgroundColor: task.color }]} />
                      </View>
                      <Text style={[styles.tableCell, styles.col2]}>{task.task}</Text>
                      <Text style={[styles.tableCell, styles.col3]}>{task.owner}</Text>
                      <Text style={[styles.tableCell, styles.col4]}>{task.start}</Text>
                      <Text style={[styles.tableCell, styles.col5]}>{task.end}</Text>
                      <Text style={[styles.tableCell, styles.col6]}>{task.durationDays || "-"}</Text>
                      <Text style={[styles.tableCell, styles.col7]}>{task.networkday || "-"}</Text>
                      <Text style={[styles.tableCell, styles.col8]}>{task.note}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>

          <Text style={styles.footer}>{data.projectName} • {category.name} Details • Generated {new Date().toLocaleDateString()}</Text>
        </Page>
      );
    })}
  </Document>
);

export default function PDFDownloadButton({ data, imageMap }: PDFProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = useCallback(async () => {
    setIsGenerating(true);
    try {
      const blob = await pdf(<TimelinePDF data={data} imageMap={imageMap} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${data.projectName.toLowerCase().replace(/\s+/g, "-")}-timeline.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  }, [data, imageMap]);

  return (
    <button
      onClick={handleDownload}
      disabled={isGenerating}
      className={`px-8 py-4 rounded-xl text-lg font-semibold transition-all transform hover:scale-105 ${
        isGenerating
          ? "bg-gray-500 cursor-wait"
          : "bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
      } text-white shadow-lg`}
    >
      {isGenerating ? (
        <span className="flex items-center gap-2">
          <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          Generating...
        </span>
      ) : (
        "📄 Download PDF Report"
      )}
    </button>
  );
}
