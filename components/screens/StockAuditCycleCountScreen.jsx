"use client";
import { useState } from "react";
import { operationsService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal, Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate } from "@/utils/format";

export default function StockAuditCycleCountScreen({ clientId, warehouseId, warehouses = [], clients = [], pushToast }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [activeAudit, setActiveAudit] = useState(null);
  const [counts, setCounts] = useState({});
  const [form, setForm] = useState({ warehouseId: warehouses[0]?._id || "", clientId: "ALL", zone: "Z01", scope: "Zone Cycle Count" });

  const { data, loading, error, reload } = useAsyncData(
    () => operationsService.listStockAudits({ clientId, warehouseId }),
    [clientId, warehouseId]
  );

  const audits = data?.data || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await operationsService.createStockAudit({
        ...form,
        warehouseId: form.warehouseId || warehouses[0]?._id,
      });
      pushToast?.("Scheduled new Stock Audit");
      setCreateOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const openDrawer = (audit) => {
    const initial = {};
    (audit.items || []).forEach((it) => {
      initial[`${it.sku}-${it.locationCode}`] = it.countedQty ?? it.systemQty;
    });
    setCounts(initial);
    setActiveAudit(audit);
  };

  const handleSubmitCount = async (flagForRecount = false) => {
    if (!activeAudit) return;
    try {
      const countArray = (activeAudit.items || []).map((it) => ({
        sku: it.sku,
        locationCode: it.locationCode,
        countedQty: Number(counts[`${it.sku}-${it.locationCode}`] ?? it.systemQty),
      }));
      const res = await operationsService.submitAuditCount(activeAudit._id, { counts: countArray, flagForRecount });
      setActiveAudit(res.data);
      pushToast?.(flagForRecount ? "Flagged for recount" : "Count submitted for reconciliation");
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleReconcile = async () => {
    if (!activeAudit) return;
    try {
      await operationsService.reconcileAudit(activeAudit._id);
      pushToast?.(`Reconciled stock audit ${activeAudit.auditId} and posted variance adjustments`);
      setActiveAudit(null);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Stock Audit & Cycle Count"
        subtitle="Schedule zone cycle counts, capture physical bin counts, and reconcile variances to the ledger"
        actions={
          <button
            type="button"
            onClick={() => {
              setForm((f) => ({ ...f, warehouseId: warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id || "" }));
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-lg">add</span>
            Create Audit
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <DataTable
        loading={loading}
        rows={audits}
        columns={[
          { key: "auditId", label: "Audit ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.auditId}</span> },
          { key: "scope", label: "Scope" },
          { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.warehouseCode || "—" },
          { key: "zone", label: "Zone" },
          { key: "assignedEmployeeName", label: "Assigned Employee" },
          { key: "scheduledDate", label: "Scheduled Date", render: (r) => formatDate(r.scheduledDate) },
          { key: "items", label: "Products Counted", align: "right", render: (r) => (r.items || []).length },
          { key: "totalVariance", label: "Variance", align: "right", render: (r) => <span className={r.totalVariance !== 0 ? "text-error font-semibold" : "text-success"}>{r.totalVariance}</span> },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            label: "Actions",
            sortable: false,
            render: (r) => (
              <button type="button" onClick={() => openDrawer(r)} className="px-3 py-1 rounded border border-outline-variant text-label-sm font-label hover:border-primary">
                {r.status === "Reconciled" ? "View" : "Enter Count"}
              </button>
            ),
          },
        ]}
      />

      <Modal open={createOpen} title="Create Stock Audit" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Audit Scope</label>
            <select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option>Zone Cycle Count</option>
              <option>Client Full Audit</option>
              <option>ABC Class A</option>
              <option>Bin Spot Check</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Warehouse *</label>
            <select required value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.warehouseCode} • {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Zone</label>
            <input value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Client Scope</label>
            <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option value="ALL">All Clients</option>
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientCode} • {c.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Schedule Audit</button>
          </div>
        </form>
      </Modal>

      <Drawer open={Boolean(activeAudit)} title={`Count Entry — ${activeAudit?.auditId || ""}`} subtitle={activeAudit?.scope} onClose={() => setActiveAudit(null)} width="max-w-2xl">
        {activeAudit && (
          <div className="flex flex-col gap-4">
            <div className="space-y-3">
              {(activeAudit.items || []).map((it) => {
                const k = `${it.sku}-${it.locationCode}`;
                const val = counts[k] ?? it.systemQty;
                const variance = Number(val) - it.systemQty;
                return (
                  <div key={k} className="p-3 rounded border border-outline-variant bg-surface-container-low flex items-center justify-between gap-4">
                    <div>
                      <div className="font-mono text-mono-md text-primary font-semibold">{it.sku} • {it.locationCode}</div>
                      <div className="text-body-sm text-on-surface-variant">{it.productName} (Batch: {it.batchNumber})</div>
                      <div className="text-body-sm text-text-secondary">System Qty: <strong>{it.systemQty}</strong></div>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min={0}
                        disabled={activeAudit.status === "Reconciled"}
                        value={val}
                        onChange={(e) => setCounts((c) => ({ ...c, [k]: e.target.value }))}
                        className="w-24 px-2.5 py-1.5 rounded border border-outline-variant bg-surface text-right font-mono"
                      />
                      <span className={`font-mono text-mono-sm w-16 text-right ${variance !== 0 ? "text-error font-semibold" : "text-success"}`}>
                        {variance >= 0 ? `+${variance}` : variance}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {activeAudit.status !== "Reconciled" && (
              <div className="flex flex-wrap justify-end gap-2 pt-4 border-t border-outline-variant">
                <button type="button" onClick={() => handleSubmitCount(true)} className="px-3 py-2 rounded border border-warning text-warning font-label text-label-md">
                  Flag for Recount
                </button>
                <button type="button" onClick={() => handleSubmitCount(false)} className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">
                  Submit Count
                </button>
                <button type="button" onClick={handleReconcile} className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg">
                  Reconcile Stock
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
