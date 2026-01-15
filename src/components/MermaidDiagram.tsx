"use client";

import { useEffect, useRef, useState, useCallback, memo } from "react";
import mermaid from "mermaid";
import type { TimelineData } from "@/app/page";

interface MermaidDiagramProps {
  data: TimelineData;
  activeCategory: string;
  onImageReady?: (imageDataUrl: string, category: string) => void;
}

mermaid.initialize({
  startOnLoad: false,
  theme: "default",
  timeline: {
    disableMulticolor: false,
  },
});

function sanitize(text: string): string {
  return text
    .replace(/:/g, " ")
    .replace(/\[/g, "(")
    .replace(/\]/g, ")")
    .replace(/\{/g, "(")
    .replace(/\}/g, ")")
    .replace(/\n/g, " ")
    .replace(/"/g, "'")
    .replace(/;/g, ",")
    .replace(/#/g, "")
    .trim();
}

// Convert SVG to PNG in background
function svgToPngAsync(svgString: string, scale: number = 3): Promise<string> {
  return new Promise((resolve, reject) => {
    requestAnimationFrame(() => {
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgString, "image/svg+xml");
      const svgElement = svgDoc.querySelector("svg");
      
      if (!svgElement) {
        reject(new Error("Invalid SVG"));
        return;
      }

      let width = parseFloat(svgElement.getAttribute("width") || "800");
      let height = parseFloat(svgElement.getAttribute("height") || "400");
      
      const viewBox = svgElement.getAttribute("viewBox");
      if (viewBox) {
        const parts = viewBox.split(" ");
        if (parts.length === 4) {
          width = parseFloat(parts[2]) || width;
          height = parseFloat(parts[3]) || height;
        }
      }

      svgElement.setAttribute("width", String(width));
      svgElement.setAttribute("height", String(height));
      
      const modifiedSvg = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([modifiedSvg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);
      
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = width * scale;
        canvas.height = height * scale;
        
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error("Could not get canvas context"));
          return;
        }
        
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.scale(scale, scale);
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        
        const pngDataUrl = canvas.toDataURL("image/png", 1.0);
        URL.revokeObjectURL(url);
        resolve(pngDataUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Failed to load SVG"));
      };
      img.src = url;
    });
  });
}

// Cache for rendered diagrams
const diagramCache = new Map<string, { svg: string; png: string }>();

function MermaidDiagramInner({ data, activeCategory, onImageReady }: MermaidDiagramProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const renderIdRef = useRef(0);

  const generateCacheKey = useCallback(() => {
    const category = data.categories.find((c) => c.name === activeCategory);
    if (!category) return "";
    return `${data.projectName}-${activeCategory}-${category.tasks.map(t => `${t.id}-${t.start}-${t.task}`).join(",")}`;
  }, [data, activeCategory]);

  useEffect(() => {
    const currentRenderId = ++renderIdRef.current;
    
    const renderDiagram = async () => {
      const category = data.categories.find((c) => c.name === activeCategory);
      if (!category || category.tasks.length === 0) {
        setError("No tasks to display");
        setIsLoading(false);
        return;
      }

      const cacheKey = generateCacheKey();
      
      // Check cache first
      const cached = diagramCache.get(cacheKey);
      if (cached) {
        if (currentRenderId !== renderIdRef.current) return;
        setSvgContent(cached.svg);
        setIsLoading(false);
        setError("");
        if (onImageReady && cached.png) {
          onImageReady(cached.png, activeCategory);
        }
        return;
      }

      setIsLoading(true);

      // Group tasks by phase
      const tasksByPhase: Record<string, typeof category.tasks> = {};
      category.tasks.forEach((task) => {
        const phase = task.phase || "Other";
        if (!tasksByPhase[phase]) tasksByPhase[phase] = [];
        tasksByPhase[phase].push(task);
      });

      let timelineCode = `timeline
    title ${sanitize(data.projectName)} - ${sanitize(activeCategory)}
`;

      Object.entries(tasksByPhase).forEach(([phase, tasks]) => {
        timelineCode += `    section ${sanitize(phase)}\n`;
        tasks.forEach((task) => {
          const timePeriod = task.start || "TBD";
          const taskName = sanitize(task.task);
          const duration = task.durationDays ? `${task.durationDays}d` : "";
          timelineCode += `        ${timePeriod} : ${taskName} ${duration}\n`;
        });
      });

      try {
        const { svg } = await mermaid.render(`mermaid-${Date.now()}`, timelineCode);
        
        if (currentRenderId !== renderIdRef.current) return;
        
        setSvgContent(svg);
        setIsLoading(false);
        setError("");

        // Convert to PNG in background (non-blocking)
        setTimeout(async () => {
          try {
            const pngDataUrl = await svgToPngAsync(svg, 3);
            diagramCache.set(cacheKey, { svg, png: pngDataUrl });
            if (onImageReady) {
              onImageReady(pngDataUrl, activeCategory);
            }
          } catch (e) {
            console.error("PNG conversion error:", e);
          }
        }, 100);
        
      } catch (err) {
        if (currentRenderId !== renderIdRef.current) return;
        console.error("Mermaid render error:", err);
        setError(`Error rendering timeline`);
        setIsLoading(false);
      }
    };

    renderDiagram();
  }, [data, activeCategory, onImageReady, generateCacheKey]);

  const downloadSVG = useCallback(() => {
    if (!svgContent) return;
    const blob = new Blob([svgContent], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.projectName}-${activeCategory}-timeline.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }, [svgContent, data.projectName, activeCategory]);

  const downloadPNG = useCallback(async () => {
    if (!svgContent) return;
    try {
      const pngDataUrl = await svgToPngAsync(svgContent, 3);
      const a = document.createElement("a");
      a.href = pngDataUrl;
      a.download = `${data.projectName}-${activeCategory}-timeline.png`;
      a.click();
    } catch (err) {
      console.error("PNG download error:", err);
    }
  }, [svgContent, data.projectName, activeCategory]);

  return (
    <div className="bg-slate-800 rounded-xl p-6 mb-6 transition-opacity duration-200">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-white">Timeline Diagram - {activeCategory}</h2>
        <div className="flex gap-2">
          <button
            onClick={downloadSVG}
            disabled={!svgContent || isLoading}
            className="bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors text-sm"
          >
            📥 SVG
          </button>
          <button
            onClick={downloadPNG}
            disabled={!svgContent || isLoading}
            className="bg-teal-600 hover:bg-teal-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors text-sm"
          >
            📥 PNG
          </button>
        </div>
      </div>
      
      <div className="relative min-h-[200px]">
        {isLoading && (
          <div className="absolute inset-0 bg-slate-700 rounded-lg flex items-center justify-center z-10">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-300">Generating diagram...</p>
            </div>
          </div>
        )}
        
        {error && !isLoading ? (
          <div className="bg-red-900/30 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
          </div>
        ) : svgContent ? (
          <div
            ref={containerRef}
            className={`bg-white rounded-lg p-4 overflow-x-auto transition-opacity duration-200 ${isLoading ? "opacity-0" : "opacity-100"}`}
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        ) : null}
      </div>
    </div>
  );
}

const MermaidDiagram = memo(MermaidDiagramInner);
export default MermaidDiagram;
