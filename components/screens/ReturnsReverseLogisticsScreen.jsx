"use client";
import { useState } from "react";
import { operationsService, outboundService, masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal, Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate } from "@/utils/format";

export default function ReturnsReverseLogisticsScreen({ clientId, warehouseId, pushToast }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [activeReturn, setActiveReturn] = useState(null);
  const [inspectForm, setInspectForm] = useState({ inspectionStatus: "Inspected - Good", disposition: "Restock to Available", inspectionRemarks: "" });
  const [createForm, setCreateForm] = useState({ orderId: "", productId: "", returnQty: 2, returnReason: "Transit carton damage" });

  const { data, loading, error, reload } = useAsyncData(
    () => operationsService.listReturns({ clientId, warehouseId }),
    [clientId, warehouseId]
  );
  const { data: ordRes } = useAsyncData(() => outboundService.listOrders({ clientId, warehouseId }), [clientId, warehouseId]);
  const { data: prodRes } = useAsyncData(() => masterService.listProducts({ clientId }), [clientId]);

  const returns = data?.data || [];
  const orders = ordRes?.data || [];
  const products = prodRes?.data || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const ordId = createForm.orderId || orders[0]?._id;
      const prodId = createForm.productId || products[0]?._id;
      await operationsService.createReturn({ ...createForm, orderId: ordId, productId: prodId });
      pushToast?.("Created return record");
      setCreateOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleInspect = async (e) => {
    e.preventDefault();
    if (!activeReturn) return;
    try {
      await operationsService.inspectReturn(activeReturn._id, inspectForm);
      pushToast?.(`Return ${activeReturn.returnId} updated (${inspectForm.disposition})`);
      setActiveReturn(null);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Returns & Reverse Logistics"
        subtitle="Log customer/RTO returns, inspect condition, and route stock to Available, Damaged/Quarantine, or Scrap"
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
            <span className="material-symbols-outlined text-title-lg">add</span>
            Create Return
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <DataTable
        loading={loading}
        rows={returns}
        columns={[
          { key: "returnId", label: "Return ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.returnId}</span> },
          { key: "orderNumber", label: "Original Order", render: (r) => <span className="font-mono">{r.orderNumber}</span> },
          { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "—" },
          { key: "sku", label: "Product", render: (r) => <span><strong className="font-mono">{r.sku}</strong> — {r.productName}</span> },
          { key: "returnQty", label: "Return Qty", align: "right" },
          { key: "returnReason", label: "Return Reason" },
          { key: "receivedDate", label: "Received Date", render: (r) => formatDate(r.receivedDate) },
          { key: "inspectionStatus", label: "Inspection Status", render: (r) => <StatusBadge status={r.inspectionStatus} /> },
          { key: "disposition", label: "Disposition", render: (r) => <StatusBadge status={r.disposition} /> },
          {
            key: "action",
            label: "Action",
            sortable: false,
            render: (r) => (
              <button
                type="button"
                onClick={() => {
                  setActiveReturn(r);
                  setInspectForm({
                    inspectionStatus: r.inspectionStatus === "Pending" ? "Inspected - Good" : r.inspectionStatus,
                    disposition: r.disposition === "Pending" ? "Restock to Available" : r.disposition,
                    inspectionRemarks: r.inspectionRemarks || "",
                  });
                }}
                className="px-3 py-1 rounded bg-primary-soft text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary"
              >
                {r.stockPosted ? "View" : "Inspect"}
              </button>
            ),
          },
        ]}
      />

      <Modal open={createOpen} title="Create Return Record" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Original Order *</label>
            <select value={createForm.orderId || orders[0]?._id || ""} onChange={(e) => setCreateForm({ ...createForm, orderId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {orders.map((o) => <option key={o._id} value={o._id}>{o.orderNumber} • {o.customerName}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Product *</label>
            <select value={createForm.productId || products[0]?._id || ""} onChange={(e) => setCreateForm({ ...createForm, productId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {products.map((p) => <option key={p._id} value={p._id}>{p.sku} • {p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label text-label-sm mb-1">Return Qty</label>
              <input type="number" min={1} value={createForm.returnQty} onChange={(e) => setCreateForm({ ...createForm, returnQty: Number(e.target.value) })} className="w-full px-3 py-2 rounded border border-outline-variant" />
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Return Reason</label>
              <input value={createForm.returnReason} onChange={(e) => setCreateForm({ ...createForm, returnReason: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Create Return</button>
          </div>
        </form>
      </Modal>

      <Drawer open={Boolean(activeReturn)} title={`Return Inspection — ${activeReturn?.returnId || ""}`} subtitle={`${activeReturn?.sku} (${activeReturn?.returnQty} units)`} onClose={() => setActiveReturn(null)}>
        {activeReturn && (
          <form onSubmit={handleInspect} className="flex flex-col gap-4">
            <div>
              <label className="block font-label text-label-sm mb-1">Inspection Finding</label>
              <select disabled={activeReturn.stockPosted} value={inspectForm.inspectionStatus} onChange={(e) => setInspectForm({ ...inspectForm, inspectionStatus: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
                <option>Inspected - Good</option>
                <option>Inspected - Damaged</option>
                <option>Inspected - Expired</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Disposition / Resolution</label>
              <select disabled={activeReturn.stockPosted} value={inspectForm.disposition} onChange={(e) => setInspectForm({ ...inspectForm, disposition: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
                <option>Restock to Available</option>
                <option>Move to Damaged/Quarantine</option>
                <option>Return to Vendor</option>
                <option>Scrap</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Inspection Remarks</label>
              <textarea disabled={activeReturn.stockPosted} rows={3} value={inspectForm.inspectionRemarks} onChange={(e) => setInspectForm({ ...inspectForm, inspectionRemarks: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
              <button type="button" onClick={() => setActiveReturn(null)} className="px-4 py-2 rounded border border-outline-variant">Close</button>
              {!activeReturn.stockPosted && (
                <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Save Inspection & Disposition</button>
              )}
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
