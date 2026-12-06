"use client";
import { useState } from "react";
import { inboundService, masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";

export default function PutawayManagementScreen({ clientId, warehouseId, pushToast }) {
  const [activeTask, setActiveTask] = useState(null);
  const [actualLocationId, setActualLocationId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, error, reload } = useAsyncData(
    () => inboundService.listPutawayTasks({ clientId, warehouseId }),
    [clientId, warehouseId]
  );
  const { data: locRes } = useAsyncData(() => masterService.listLocations({ warehouseId }), [warehouseId]);

  const tasks = data?.data || [];
  const locations = locRes?.data || [];

  const openTask = (task) => {
    setActiveTask(task);
    setActualLocationId(task.suggestedLocationId?._id || "");
  };

  const handleComplete = async () => {
    if (!activeTask) return;
    setSubmitting(true);
    try {
      await inboundService.completePutaway(activeTask._id, { actualLocationId });
      pushToast?.(`Put-away ${activeTask.taskId} completed & posted to bin ledger`);
      setActiveTask(null);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Put-away Management"
        subtitle="Move QC-released stock from Receiving Docks into optimal Storage and Pick Face bins"
      />

      <ErrorBanner message={error} onRetry={reload} />

      <DataTable
        loading={loading}
        rows={tasks}
        columns={[
          { key: "taskId", label: "Task ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.taskId}</span> },
          { key: "grnNumber", label: "GRN Number", render: (r) => <span className="font-mono">{r.grnNumber}</span> },
          { key: "sku", label: "Product", render: (r) => <span><strong className="font-mono">{r.sku}</strong> — {r.productName}</span> },
          { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "—" },
          { key: "sourceLocationId", label: "Source Location", render: (r) => <span className="font-mono">{r.sourceLocationId?.locationCode}</span> },
          { key: "suggestedLocationId", label: "Suggested Bin", render: (r) => <span className="font-mono text-primary">{r.suggestedLocationId?.locationCode}</span> },
          { key: "quantity", label: "Quantity", align: "right" },
          { key: "assignedEmployeeName", label: "Assigned Employee" },
          { key: "priority", label: "Priority", render: (r) => <StatusBadge status={r.priority} /> },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "action",
            label: "Action",
            sortable: false,
            render: (r) => (
              <button
                type="button"
                onClick={() => openTask(r)}
                className="px-3 py-1 rounded bg-primary-soft text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary"
              >
                {r.status === "Completed" ? "View" : "Execute"}
              </button>
            ),
          },
        ]}
      />

      <Drawer
        open={Boolean(activeTask)}
        title={`Execute Put-away — ${activeTask?.taskId || ""}`}
        subtitle={`${activeTask?.sku} • ${activeTask?.quantity} units`}
        onClose={() => setActiveTask(null)}
      >
        {activeTask && (
          <div className="flex flex-col gap-4">
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant space-y-2 text-body-md">
              <div><span className="text-text-secondary">Product:</span> <strong>{activeTask.productName}</strong></div>
              <div><span className="text-text-secondary">Source Dock:</span> <span className="font-mono">{activeTask.sourceLocationId?.locationCode}</span></div>
              <div><span className="text-text-secondary">Suggested Bin:</span> <span className="font-mono text-primary">{activeTask.suggestedLocationId?.locationCode}</span></div>
              <div><span className="text-text-secondary">Quantity:</span> <strong>{activeTask.quantity}</strong></div>
            </div>

            <div>
              <label className="block font-label text-label-sm mb-1">Confirm / Override Destination Bin</label>
              <select
                disabled={activeTask.status === "Completed"}
                value={actualLocationId}
                onChange={(e) => setActualLocationId(e.target.value)}
                className="w-full px-3 py-2 rounded border border-outline-variant bg-surface font-mono text-body-md"
              >
                {locations
                  .filter((l) => ["Storage Bin", "Pick Face"].includes(l.type))
                  .map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.locationCode} ({l.type} • {l.storageCondition})
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
              <button type="button" onClick={() => setActiveTask(null)} className="px-4 py-2 rounded border border-outline-variant">
                Cancel
              </button>
              {activeTask.status !== "Completed" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleComplete}
                  className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? "Posting..." : "Complete Put-away"}
                </button>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
