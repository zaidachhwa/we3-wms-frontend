"use client";
import { useState } from "react";
import { masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatInr, downloadTextFile } from "@/utils/format";

const EMPTY = {
  clientId: "",
  sku: "",
  name: "",
  category: "Beverages",
  brand: "",
  uom: "PCS",
  packSize: 12,
  weightKg: 0.5,
  hsnCode: "09023020",
  unitPriceInr: 250,
  batchTracked: true,
  expiryTracked: true,
  serialTracked: false,
};

export default function ProductSkuManagementScreen({ clientId, clients = [], onOpenProductDetails, pushToast, globalSearch }) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [csvText, setCsvText] = useState("sku,name,category,brand,uom,hsnCode,unitPriceInr\nACP-NEW-100,Organic Darjeeling Tea 100g,Beverages,Aarav Gold,PACK,09023020,310");
  const [importClientId, setImportClientId] = useState("");

  const effectiveSearch = search || globalSearch || "";
  const { data, loading, error, reload } = useAsyncData(
    () => masterService.listProducts({ clientId, search: effectiveSearch }),
    [clientId, effectiveSearch]
  );

  const products = data?.data || [];

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        clientId: form.clientId || (clientId !== "ALL" ? clientId : clients[0]?._id),
        packSize: Number(form.packSize),
        weightKg: Number(form.weightKg),
        unitPriceInr: Number(form.unitPriceInr),
      };
      if (editing) {
        await masterService.updateProduct(editing._id, payload);
        pushToast?.(`Updated SKU ${payload.sku}`);
      } else {
        await masterService.createProduct(payload);
        pushToast?.(`Created SKU ${payload.sku}`);
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    try {
      const lines = csvText.trim().split(/\r?\n/);
      const headers = lines[0].split(",").map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const vals = line.split(",").map((v) => v.trim());
        const obj = {};
        headers.forEach((h, i) => {
          obj[h] = vals[i];
        });
        return obj;
      });
      const cid = importClientId || (clientId !== "ALL" ? clientId : clients[0]?._id);
      const res = await masterService.importProducts({ clientId: cid, rows });
      pushToast?.(`Imported ${res.importedCount} SKU(s)`);
      setImportOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleExport = () => {
    const csv = [
      "Product ID,Client,SKU,Name,Category,HSN,UOM,Price INR,Status",
      ...products.map((p) => `${p.productCode},"${p.clientId?.name || ""}",${p.sku},"${p.name}",${p.category},${p.hsnCode},${p.uom},${p.unitPriceInr},${p.status}`),
    ].join("\n");
    downloadTextFile("we3-products-catalog.csv", csv);
    pushToast?.("Exported product catalog CSV");
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Product & SKU Management"
        subtitle="Client-owned SKU master with HSN tax codes, tracking flags, and bulk CSV import"
        actions={
          <>
            <button type="button" onClick={() => setImportOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary">
              <span className="material-symbols-outlined text-title-md">upload_file</span>
              Bulk Import CSV
            </button>
            <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary">
              <span className="material-symbols-outlined text-title-md">download</span>
              Export
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm({ ...EMPTY, clientId: clientId !== "ALL" ? clientId : clients[0]?._id || "" });
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
            >
              <span className="material-symbols-outlined text-title-lg">add</span>
              Add Product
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
          placeholder="Search SKU, product name, brand, product ID..."
          className="flex-1 min-w-[240px] px-3 py-1.5 rounded border border-outline-variant text-body-md focus:border-primary focus:outline-none"
        />
      </div>

      <DataTable
        loading={loading}
        rows={products}
        onRowClick={(r) => onOpenProductDetails?.(r._id)}
        columns={[
          { key: "productCode", label: "Product ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.productCode}</span> },
          { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "—" },
          { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-mono-md">{r.sku}</span> },
          {
            key: "name",
            label: "Product Name",
            render: (r) => (
              <div>
                <div className="font-label text-label-md">{r.name}</div>
                <div className="text-[11px] text-text-secondary">HSN: {r.hsnCode || "—"} • {formatInr(r.unitPriceInr)}</div>
              </div>
            ),
          },
          { key: "category", label: "Category" },
          { key: "uom", label: "UOM" },
          { key: "packSize", label: "Pack", align: "right" },
          { key: "batchTracked", label: "Batch", render: (r) => (r.batchTracked ? "Yes" : "No") },
          { key: "expiryTracked", label: "Expiry", render: (r) => (r.expiryTracked ? "Yes" : "No") },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            label: "Actions",
            sortable: false,
            render: (r) => (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditing(r);
                  setForm({
                    clientId: r.clientId?._id || r.clientId,
                    sku: r.sku,
                    name: r.name,
                    category: r.category,
                    brand: r.brand || "",
                    uom: r.uom,
                    packSize: r.packSize,
                    weightKg: r.weightKg,
                    hsnCode: r.hsnCode || "",
                    unitPriceInr: r.unitPriceInr,
                    batchTracked: r.batchTracked,
                    expiryTracked: r.expiryTracked,
                    serialTracked: r.serialTracked,
                  });
                  setModalOpen(true);
                }}
                className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary"
              >
                Edit
              </button>
            ),
          },
        ]}
      />

      <Modal open={modalOpen} title={editing ? `Edit Product — ${editing.sku}` : "Add New Product / SKU"} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Client *</label>
            <select required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientCode} • {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">SKU Code *</label>
            <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-label text-label-sm mb-1">Product Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Category</label>
            <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Brand</label>
            <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">UOM</label>
            <select value={form.uom} onChange={(e) => setForm({ ...form, uom: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option>PCS</option><option>PACK</option><option>BOX</option><option>CASE</option><option>KG</option><option>LTR</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">HSN Code</label>
            <input value={form.hsnCode} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Unit Price (INR)</label>
            <input type="number" min={0} value={form.unitPriceInr} onChange={(e) => setForm({ ...form, unitPriceInr: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Pack Size</label>
            <input type="number" min={1} value={form.packSize} onChange={(e) => setForm({ ...form, packSize: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-body-md"><input type="checkbox" checked={form.batchTracked} onChange={(e) => setForm({ ...form, batchTracked: e.target.checked })} /> Batch Tracked</label>
            <label className="inline-flex items-center gap-2 text-body-md"><input type="checkbox" checked={form.expiryTracked} onChange={(e) => setForm({ ...form, expiryTracked: e.target.checked })} /> Expiry Tracked</label>
            <label className="inline-flex items-center gap-2 text-body-md"><input type="checkbox" checked={form.serialTracked} onChange={(e) => setForm({ ...form, serialTracked: e.target.checked })} /> Serial Tracked</label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Save Product</button>
          </div>
        </form>
      </Modal>

      <Modal open={importOpen} title="Bulk Import SKUs (CSV)" onClose={() => setImportOpen(false)}>
        <form onSubmit={handleImport} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Target Client *</label>
            <select value={importClientId || clients[0]?._id || ""} onChange={(e) => setImportClientId(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientCode} • {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">CSV Rows (header + lines)</label>
            <textarea rows={6} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-mono-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setImportOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Validate & Import</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
