"use client";
import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export default function Code128Barcode({
  value = "WE3-CODE128",
  format = "50x25mm",
  title = "",
  subtitle = "",
  showLabelChrome = true,
}) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, String(value), {
        format: "CODE128",
        lineColor: "#1C1A24",
        width: format === "100x50mm" ? 2 : 1.5,
        height: format === "100x50mm" ? 56 : format === "50x30mm" ? 42 : 34,
        displayValue: true,
        fontSize: format === "100x50mm" ? 13 : 11,
        font: "JetBrains Mono, monospace",
        margin: 4,
        background: "#FFFFFF",
      });
    } catch {
      // Fallback if unsupported characters appear
    }
  }, [value, format]);

  if (!showLabelChrome) {
    return <svg ref={svgRef} className="max-w-full h-auto" />;
  }

  const sizeClass =
    format === "100x50mm"
      ? "w-[360px] min-h-[180px] p-4"
      : format === "50x30mm"
        ? "w-[260px] min-h-[150px] p-3"
        : "w-[240px] min-h-[125px] p-2.5";

  return (
    <div className={`bg-white border border-outline-variant rounded flex flex-col items-center justify-between text-center shadow-sm ${sizeClass}`}>
      <div className="w-full flex items-center justify-between border-b border-outline-variant pb-1 mb-1">
        <span className="font-label text-[10px] font-bold text-primary uppercase tracking-wider">WE3 WMS</span>
        <span className="font-mono text-[10px] text-text-secondary">{format}</span>
      </div>
      {title && <div className="font-label text-label-sm text-on-surface font-semibold truncate w-full">{title}</div>}
      <svg ref={svgRef} className="max-w-full h-auto my-1" />
      {subtitle && <div className="font-body text-[11px] text-on-surface-variant truncate w-full">{subtitle}</div>}
    </div>
  );
}
