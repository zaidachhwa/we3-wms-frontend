"use client";
import { useState } from "react";
import { inboundService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";

export default function QualityInspectionScreen({ clientId, warehouseId, onNavigate, pushToast }) {
  const [selected, setSelected] = useState(null);
  const [passedQty, setPassedQty] = useState(0);
  const [failedQty, setFailedQty] = useState(0);
  const [defectCategory, setDefectCategory] = useState("None");
  const [remarks, setRemarks] = useState("");
  const [checklist, setChecklist] = useState({
    packagingIntact: true,
    labelLegible: true,
    expiryVerified: true,
    temperatureOk: true,
  });

  const { data, loading, error, reload } = useAsyncData(
    () => inboundService.listQualityInspections({ clientId, warehouseId }),
    [clientId, warehouseId]
  );

  const rows = data?.data || [];
  const active = selected || rows.find((r) => r.status === "Pending") || rows[0];

  const selectRow = (row) => {
    setSelected(row);
    setPassedQty(row.passedQty);
    setFailedQty(row.failedQty);
    setDefectCategory(row.defectCategory || "None");
    setRemarks(row.remarks || "");
    setChecklist(row.checklist || { packagingIntact: true, labelLegible: true, expiryVerified: true, temperatureOk: true });
  };

  const handleDecision = async (decision) => {
    if (!active) return;
    try {
      const res = await inboundService.decideQualityInspection(active._id, {
        decision,
        passedQty: Number(passedQty || active.passedQty),
        failedQty: Number(failedQty || active.failedQty),
        defectCategory,
        remarks,
        checklist,
      });
      pushToast?.(
        res.data?.putawayTask
          ? `QC Approved! Put-away task ${res.data.putawayTask.taskId} created.`
          : `Inspection updated: ${decision}`
      );
      setSelected(null);
      reload();
      if (decision === "Approve & Release") {
        onNavigate("putaway");
      }
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Quality Inspection"
        subtitle="Inspect received GRN stock, log defects, release quarantined units, and trigger put-away tasks"
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <DataTable
            loading={loading}
            rows={rows}
            onRowClick={selectRow}
            columns={[
              { key: "inspectionNumber", label: "QI ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.inspectionNumber}</span> },
              { key: "grnNumber", label: "GRN #", render: (r) => <span className="font-mono">{r.grnNumber}</span> },
              { key: "sku", label: "SKU", render: (r) => <span className="font-mono">{r.sku}</span> },
              { key: "inspectedQty", label: "Qty", align: "right" },
              { key: "quarantinedQty", label: "In QC Hold", align: "right" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        </div>

        <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <div>
              <h2 className="font-headline text-title-lg text-primary">Inspection Findings & Disposition</h2>
              <p className="font-mono text-mono-sm text-text-secondary">
                {active ? `${active.inspectionNumber} • ${active.sku} (Batch ${active.batchNumber})` : "No inspection selected"}
              </p>
            </div>
            {active && <StatusBadge status={active.status} />}
          </div>

          {active && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-label text-label-sm mb-1">Passed Qty</label>
                  <input type="number" min={0} value={selected ? passedQty : active.passedQty} onChange={(e) => { setSelected(active); setPassedQty(e.target.value); }} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Failed / Damaged Qty</label>
                  <input type="number" min={0} value={selected ? failedQty : active.failedQty} onChange={(e) => { setSelected(active); setFailedQty(e.target.value); }} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 p-3 rounded bg-surface-container-low border border-outline-variant">
                {[
                  { k: "packagingIntact", label: "Packaging Intact" },
                  { k: "labelLegible", label: "Label / Barcode Legible" },
                  { k: "expiryVerified", label: "Expiry / Shelf Life OK" },
                  { k: "temperatureOk", label: "Storage Temp Verified" },
                ].map((item) => (
                  <label key={item.k} className="inline-flex items-center gap-2 text-body-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(checklist[item.k])}
                      onChange={(e) => setChecklist((c) => ({ ...c, [item.k]: e.target.checked }))}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block font-label text-label-sm mb-1">Defect Category</label>
                <input value={defectCategory} onChange={(e) => setDefectCategory(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
              </div>

              <div>
                <label className="block font-label text-label-sm mb-1">Inspector Remarks</label>
                <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-outline-variant">
                <button type="button" onClick={() => handleDecision("Hold for Review")} className="px-3 py-2 rounded border border-warning text-warning font-label text-label-md">
                  Hold for Review
                </button>
                <button type="button" onClick={() => handleDecision("Reject")} className="px-3 py-2 rounded border border-error text-error font-label text-label-md">
                  Reject
                </button>
                <button
                  type="button"
                  disabled={active.putawayGenerated}
                  onClick={() => handleDecision("Approve & Release")}
                  className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-40"
                >
                  Approve & Release
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
