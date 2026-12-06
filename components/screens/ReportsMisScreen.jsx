"use client";
import { useState } from "react";
import { adminService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { downloadTextFile, formatInr, formatNumber } from "@/utils/format";

const REPORT_TYPES = [
  { id: "inventory", label: "Client-wise Inventory" },
  { id: "inbound", label: "Inbound & ASN Report" },
  { id: "outbound", label: "Outbound Order MIS" },
  { id: "finance", label: "Billing & Revenue MIS" },
];

export default function ReportsMisScreen({ clientId, warehouseId, pushToast }) {
  const [reportType, setReportType] = useState("inventory");
  const [viewMode, setViewMode] = useState("both");

  const { data, loading, error, reload } = useAsyncData(
    () => adminService.getMisReport(reportType, { clientId, warehouseId }),
    [reportType, clientId, warehouseId]
  );

  const report = data?.data || { title: "MIS Report", rows: [] };
  const rows = report.rows || [];

  const handleExportCsv = async () => {
    try {
      const csv = await adminService.exportMisCsv(reportType, { clientId, warehouseId });
      downloadTextFile(`we3-${reportType}-mis.csv`, csv);
      pushToast?.(`Exported ${report.title} CSV`);
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const columns =
    rows.length > 0
      ? Object.keys(rows[0]).map((k) => ({
          key: k,
          label: k.replace(/([A-Z])/g, " $1").trim(),
          align: typeof rows[0][k] === "number" ? "right" : "left",
          render: (r) => {
            const v = r[k];
            if (typeof v === "number" && k.toLowerCase().includes("inr")) return formatInr(v);
            if (typeof v === "number") return formatNumber(v);
            return String(v ?? "—");
          },
        }))
      : [];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Reports & MIS Centre"
        subtitle="Filter operational analytics across Inventory, Inbound, Outbound, and Finance with CSV export"
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setViewMode("both")} className={`px-3 py-1.5 rounded border text-label-sm ${viewMode === "both" ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant"}`}>Chart + Table</button>
            <button type="button" onClick={() => setViewMode("chart")} className={`px-3 py-1.5 rounded border text-label-sm ${viewMode === "chart" ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant"}`}>Chart Only</button>
            <button type="button" onClick={() => setViewMode("table")} className={`px-3 py-1.5 rounded border text-label-sm ${viewMode === "table" ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant"}`}>Table Only</button>
            <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
              <span className="material-symbols-outlined text-title-md">download</span>
              Export CSV
            </button>
          </div>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setReportType(rt.id)}
            className={`px-4 py-2 rounded border font-label text-label-md ${
              reportType === rt.id ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant text-on-surface"
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      {viewMode !== "table" && rows.length > 0 && (
        <section className="bg-surface border border-outline-variant rounded-md p-5">
          <h2 className="font-headline text-title-lg text-primary mb-4">{report.title} — Visual Breakdown</h2>
          <div className="space-y-3">
            {rows.slice(0, 8).map((r, i) => {
              const label = r.client || r.reference || r.orderNumber || r.invoiceNumber || `Row ${i + 1}`;
              const numericKey = Object.keys(r).find((k) => typeof r[k] === "number");
              const val = numericKey ? r[numericKey] : 0;
              const maxVal = Math.max(1, ...rows.map((x) => (numericKey ? x[numericKey] || 0 : 1)));
              const pct = Math.min(100, Math.round((val / maxVal) * 100));
              return (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-48 truncate font-label text-label-sm">{label}</div>
                  <div className="flex-1 h-4 bg-surface-container rounded overflow-hidden">
                    <div className="h-full bg-primary rounded" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="w-28 text-right font-mono text-mono-sm tabular-nums">{formatNumber(val)}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {viewMode !== "chart" && <DataTable loading={loading} rows={rows} columns={columns} rowKey="reference" />}
    </div>
  );
}
