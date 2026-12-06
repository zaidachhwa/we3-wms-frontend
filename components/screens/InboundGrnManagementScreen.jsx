"use client";
import { useState } from "react";
import { inboundService, masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate, formatNumber } from "@/utils/format";

export default function InboundGrnManagementScreen({ clientId, warehouseId, clients = [], warehouses = [], onNavigate, pushToast, globalSearch }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);

  const [asnForm, setAsnForm] = useState({
    clientId: "",
    warehouseId: "",
    supplierName: "",
    poReference: "",
    vehicleNumber: "",
    expectedDate: new Date().toISOString().slice(0, 10),
    items: [{ productId: "", expectedQty: 100, batchNumber: "BCH-2650" }],
  });

  const effectiveSearch = search || globalSearch || "";
  const { data, loading, error, reload } = useAsyncData(
    () => inboundService.listAsns({ clientId, warehouseId, search: effectiveSearch, status: statusFilter }),
    [clientId, warehouseId, effectiveSearch, statusFilter]
  );

  const { data: prodRes } = useAsyncData(
    () => masterService.listProducts({ clientId: asnForm.clientId || clientId }),
    [asnForm.clientId, clientId]
  );
  const products = prodRes?.data || [];
  const asns = data?.data || [];

  const handleCreateAsn = async (e) => {
    e.preventDefault();
    try {
      const cid = asnForm.clientId || (clientId !== "ALL" ? clientId : clients[0]?._id);
      const wid = asnForm.warehouseId || (warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id);
      const items = asnForm.items
        .filter((i) => i.productId || products[0]?._id)
        .map((i) => ({ ...i, productId: i.productId || products[0]?._id, expectedQty: Number(i.expectedQty) }));

      await inboundService.createAsn({ ...asnForm, clientId: cid, warehouseId: wid, items });
      pushToast?.("Created Advance Shipment Notice (ASN)");
      setCreateOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Inbound Management / ASN"
        subtitle="Schedule supplier Advance Shipment Notices and initiate dock receiving / GRN"
        actions={
          <>
            <button type="button" onClick={() => onNavigate("goods-receiving")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary">
              <span className="material-symbols-outlined text-title-md">assignment_turned_in</span>
              GRN Workbench
            </button>
            <button
              type="button"
              onClick={() => {
                setAsnForm((f) => ({
                  ...f,
                  clientId: clientId !== "ALL" ? clientId : clients[0]?._id || "",
                  warehouseId: warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id || "",
                }));
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
            >
              <span className="material-symbols-outlined text-title-lg">add</span>
              Create ASN
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="bg-surface border border-outline-variant rounded-md p-3 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ASN number or supplier..."
          className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-outline-variant text-body-md focus:border-primary focus:outline-none"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-body-md">
          <option value="ALL">All ASN Statuses</option>
          <option>Scheduled</option>
          <option>In Transit</option>
          <option>Arrived</option>
          <option>Receiving</option>
          <option>GRN Completed</option>
        </select>
      </div>

      <DataTable
        loading={loading}
        rows={asns}
        columns={[
          { key: "asnNumber", label: "ASN Number", render: (r) => <span className="font-mono text-primary font-semibold">{r.asnNumber}</span> },
          { key: "clientId", label: "Client", render: (r) => r.clientId?.name || "—" },
          { key: "supplierName", label: "Supplier" },
          { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.warehouseCode || "—" },
          { key: "expectedDate", label: "Expected Date", render: (r) => formatDate(r.expectedDate) },
          { key: "items", label: "Total SKUs", align: "right", render: (r) => (r.items || []).length },
          { key: "totalExpectedQty", label: "Expected Qty", align: "right", render: (r) => formatNumber(r.totalExpectedQty) },
          { key: "totalReceivedQty", label: "Received Qty", align: "right", render: (r) => formatNumber(r.totalReceivedQty) },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            label: "Actions",
            sortable: false,
            render: (r) => (
              <button
                type="button"
                onClick={() => onNavigate("goods-receiving", { selectedId: r._id })}
                className="px-3 py-1 rounded bg-primary-soft text-primary font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors"
              >
                {r.status === "GRN Completed" ? "View GRN" : "Receive Goods"}
              </button>
            ),
          },
        ]}
      />

      <Modal open={createOpen} title="Create Advance Shipment Notice (ASN)" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateAsn} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Client *</label>
            <select required value={asnForm.clientId} onChange={(e) => setAsnForm({ ...asnForm, clientId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientCode} • {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Warehouse *</label>
            <select required value={asnForm.warehouseId} onChange={(e) => setAsnForm({ ...asnForm, warehouseId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.warehouseCode} • {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Supplier Name *</label>
            <input required placeholder="e.g. Assam Tea Estates Ltd" value={asnForm.supplierName} onChange={(e) => setAsnForm({ ...asnForm, supplierName: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Expected Arrival Date</label>
            <input type="date" value={asnForm.expectedDate} onChange={(e) => setAsnForm({ ...asnForm, expectedDate: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">PO Reference</label>
            <input value={asnForm.poReference} onChange={(e) => setAsnForm({ ...asnForm, poReference: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Vehicle Number</label>
            <input value={asnForm.vehicleNumber} onChange={(e) => setAsnForm({ ...asnForm, vehicleNumber: e.target.value })} placeholder="MH-04-XX-0000" className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
          </div>
          <div className="sm:col-span-2 border-t border-outline-variant pt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label text-label-md text-primary">ASN Line Items</span>
              <button
                type="button"
                onClick={() => setAsnForm((f) => ({ ...f, items: [...f.items, { productId: products[0]?._id || "", expectedQty: 50, batchNumber: "BCH-NEW" }] }))}
                className="text-label-sm font-label text-primary hover:underline"
              >
                + Add Line
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {asnForm.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <select
                    value={item.productId || products[0]?._id || ""}
                    onChange={(e) => {
                      const next = [...asnForm.items];
                      next[idx].productId = e.target.value;
                      setAsnForm({ ...asnForm, items: next });
                    }}
                    className="col-span-6 px-2 py-1.5 rounded border border-outline-variant bg-surface text-body-sm"
                  >
                    {products.map((p) => <option key={p._id} value={p._id}>{p.sku} • {p.name}</option>)}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={item.expectedQty}
                    onChange={(e) => {
                      const next = [...asnForm.items];
                      next[idx].expectedQty = e.target.value;
                      setAsnForm({ ...asnForm, items: next });
                    }}
                    className="col-span-3 px-2 py-1.5 rounded border border-outline-variant text-body-sm"
                  />
                  <input
                    value={item.batchNumber}
                    onChange={(e) => {
                      const next = [...asnForm.items];
                      next[idx].batchNumber = e.target.value;
                      setAsnForm({ ...asnForm, items: next });
                    }}
                    placeholder="Batch"
                    className="col-span-3 px-2 py-1.5 rounded border border-outline-variant font-mono text-body-sm"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Create ASN</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
