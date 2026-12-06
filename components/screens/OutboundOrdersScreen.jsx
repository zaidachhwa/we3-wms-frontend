"use client";
import { useState } from "react";
import { outboundService, masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate, formatNumber } from "@/utils/format";

export default function OutboundOrdersScreen({ clientId, warehouseId, clients = [], warehouses = [], onOpenOrderDetails, pushToast, globalSearch }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    clientId: "",
    warehouseId: "",
    customerName: "",
    customerCity: "",
    channel: "B2B",
    priority: "Normal",
    requestedDispatchDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    items: [{ productId: "", orderedQty: 50 }],
  });

  const effectiveSearch = search || globalSearch || "";
  const { data, loading, error, reload } = useAsyncData(
    () => outboundService.listOrders({ clientId, warehouseId, search: effectiveSearch, status: statusFilter }),
    [clientId, warehouseId, effectiveSearch, statusFilter]
  );

  const { data: prodRes } = useAsyncData(
    () => masterService.listProducts({ clientId: form.clientId || clientId }),
    [form.clientId, clientId]
  );
  const products = prodRes?.data || [];
  const orders = data?.data || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const cid = form.clientId || (clientId !== "ALL" ? clientId : clients[0]?._id);
      const wid = form.warehouseId || (warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id);
      const items = form.items.map((i) => ({
        productId: i.productId || products[0]?._id,
        orderedQty: Number(i.orderedQty),
      }));
      const res = await outboundService.createOrder({ ...form, clientId: cid, warehouseId: wid, items });
      pushToast?.(`Created outbound order ${res.data.orderNumber}`);
      setCreateOpen(false);
      reload();
      onOpenOrderDetails?.(res.data._id);
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Order Management"
        subtitle="Manage B2B, D2C, and Retail DC outbound orders and trigger FEFO stock allocation"
        actions={
          <button
            type="button"
            onClick={() => {
              setForm((f) => ({
                ...f,
                clientId: clientId !== "ALL" ? clientId : clients[0]?._id || "",
                warehouseId: warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id || "",
              }));
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-lg">add</span>
            Create Order
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="bg-surface border border-outline-variant rounded-md p-3 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order number or customer..."
          className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-outline-variant text-body-md focus:border-primary focus:outline-none"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-body-md">
          <option value="ALL">All Fulfilment Statuses</option>
          {["Pending Allocation", "Partially Allocated", "Allocated", "Picking", "Picked", "Packing", "Packed", "Dispatched", "Delivered"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        loading={loading}
        rows={orders}
        onRowClick={(r) => onOpenOrderDetails?.(r._id)}
        columns={[
          { key: "orderNumber", label: "Order Number", render: (r) => <span className="font-mono text-primary font-semibold">{r.orderNumber}</span> },
          { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "—" },
          { key: "customerName", label: "Customer / Consignee" },
          { key: "orderDate", label: "Order Date", render: (r) => formatDate(r.orderDate) },
          { key: "requestedDispatchDate", label: "Req. Dispatch", render: (r) => formatDate(r.requestedDispatchDate) },
          { key: "channel", label: "Channel" },
          { key: "items", label: "Items", align: "right", render: (r) => (r.items || []).length },
          { key: "totalOrderedQty", label: "Total Qty", align: "right", render: (r) => formatNumber(r.totalOrderedQty) },
          { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.warehouseCode || "—" },
          { key: "priority", label: "Priority", render: (r) => <StatusBadge status={r.priority} /> },
          { key: "status", label: "Fulfilment Status", render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Modal open={createOpen} title="Create Outbound Order" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Client *</label>
            <select required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientCode} • {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Warehouse *</label>
            <select required value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.warehouseCode} • {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Customer / DC Name *</label>
            <input required placeholder="e.g. Reliance Smart Hub" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">City</label>
            <input placeholder="Mumbai" value={form.customerCity} onChange={(e) => setForm({ ...form, customerCity: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Channel</label>
            <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option>B2B</option><option>Retail DC</option><option>D2C</option><option>B2C</option><option>Marketplace</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Priority</label>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option>Urgent</option><option>High</option><option>Normal</option><option>Low</option>
            </select>
          </div>
          <div className="sm:col-span-2 border-t border-outline-variant pt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label text-label-md text-primary">Order Items</span>
              <button type="button" onClick={() => setForm((f) => ({ ...f, items: [...f.items, { productId: products[0]?._id || "", orderedQty: 25 }] }))} className="text-label-sm font-label text-primary hover:underline">
                + Add Line
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {form.items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <select
                    value={it.productId || products[0]?._id || ""}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].productId = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    className="col-span-8 px-2 py-1.5 rounded border border-outline-variant bg-surface text-body-sm"
                  >
                    {products.map((p) => <option key={p._id} value={p._id}>{p.sku} • {p.name}</option>)}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={it.orderedQty}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].orderedQty = e.target.value;
                      setForm({ ...form, items: next });
                    }}
                    className="col-span-4 px-2 py-1.5 rounded border border-outline-variant text-body-sm"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Create Order</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
