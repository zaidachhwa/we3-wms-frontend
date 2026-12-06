"use client";
import { useState } from "react";
import { outboundService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDateTime } from "@/utils/format";

const STRATEGIES = ["ALL", "Wave Picking", "Single Order Picking", "Batch Picking", "Zone Picking"];

export default function PickingManagementScreen({ clientId, warehouseId, onNavigate, pushToast }) {
  const [strategy, setStrategy] = useState("ALL");
  const [activeTask, setActiveTask] = useState(null);
  const [pickedMap, setPickedMap] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, error, reload } = useAsyncData(
    () => outboundService.listPickingTasks({ clientId, warehouseId, strategy }),
    [clientId, warehouseId, strategy]
  );

  const tasks = data?.data || [];

  const openPickDrawer = (task) => {
    const map = {};
    (task.items || []).forEach((it) => {
      map[`${it.sku}-${it.batchNumber}`] = it.qtyPicked || it.qtyToPick;
    });
    setPickedMap(map);
    setActiveTask(task);
  };

  const handleConfirmPick = async () => {
    if (!activeTask) return;
    setSubmitting(true);
    try {
      const items = (activeTask.items || []).map((it) => ({
        sku: it.sku,
        batchNumber: it.batchNumber,
        qtyPicked: Number(pickedMap[`${it.sku}-${it.batchNumber}`] ?? it.qtyToPick),
      }));
      const res = await outboundService.completePickTask(activeTask._id, { items });
      pushToast?.(`Pick ${activeTask.pickTaskId} completed! Packing ${res.data.packingRecord.packId} created.`);
      setActiveTask(null);
      reload();
      onNavigate("packing");
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Picking Management"
        subtitle="Execute Wave, Single Order, Batch, and Zone picking tasks from reserved bins"
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="flex flex-wrap gap-2">
        {STRATEGIES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStrategy(s)}
            className={`px-3 py-1.5 rounded border font-label text-label-md ${
              strategy === s ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant text-on-surface hover:border-primary"
            }`}
          >
            {s === "ALL" ? `All Strategies (${tasks.length})` : s}
          </button>
        ))}
      </div>

      <DataTable
        loading={loading}
        rows={tasks}
        columns={[
          { key: "pickTaskId", label: "Pick Task / Wave", render: (r) => <span className="font-mono text-primary font-semibold">{r.pickTaskId}</span> },
          { key: "orderNumber", label: "Order Number", render: (r) => <span className="font-mono">{r.orderNumber}</span> },
          { key: "strategy", label: "Strategy" },
          { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.warehouseCode || "—" },
          { key: "assignedPickerName", label: "Assigned Picker" },
          { key: "items", label: "Items", align: "right", render: (r) => (r.items || []).length },
          { key: "totalQty", label: "Total Qty", align: "right" },
          { key: "priority", label: "Priority", render: (r) => <StatusBadge status={r.priority} /> },
          { key: "createdAt", label: "Created Time", render: (r) => formatDateTime(r.createdAt) },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "action",
            label: "Action",
            sortable: false,
            render: (r) => (
              <button
                type="button"
                onClick={() => openPickDrawer(r)}
                className="px-3 py-1 rounded bg-primary-soft text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary"
              >
                {r.status === "Completed" ? "View" : "Pick"}
              </button>
            ),
          },
        ]}
      />

      <Drawer open={Boolean(activeTask)} title={`Pick Execution — ${activeTask?.pickTaskId || ""}`} subtitle={`Order ${activeTask?.orderNumber || ""}`} onClose={() => setActiveTask(null)} width="max-w-xl">
        {activeTask && (
          <div className="flex flex-col gap-4">
            {(activeTask.items || []).map((it) => {
              const k = `${it.sku}-${it.batchNumber}`;
              return (
                <div key={k} className="p-4 rounded border border-outline-variant bg-surface-container-low flex items-center justify-between gap-4">
                  <div>
                    <div className="font-mono text-mono-md text-primary font-semibold">{it.locationCode}</div>
                    <div className="font-label text-label-md">{it.sku} — {it.productName}</div>
                    <div className="text-body-sm text-text-secondary">Batch: {it.batchNumber} • Target: <strong>{it.qtyToPick}</strong></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={it.qtyToPick}
                      disabled={activeTask.status === "Completed"}
                      value={pickedMap[k] ?? it.qtyToPick}
                      onChange={(e) => setPickedMap((m) => ({ ...m, [k]: e.target.value }))}
                      className="w-24 px-2.5 py-1.5 rounded border border-outline-variant bg-surface text-right font-mono"
                    />
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
              <button type="button" onClick={() => setActiveTask(null)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
              {activeTask.status !== "Completed" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmPick}
                  className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? "Posting Pick..." : "Confirm Quantity & Complete"}
                </button>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
