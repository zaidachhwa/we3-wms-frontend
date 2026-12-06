"use client";
import { useState } from "react";
import { masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatNumber } from "@/utils/format";

const EMPTY = {
  name: "",
  type: "Fulfilment Hub",
  city: "",
  state: "",
  pincode: "",
  totalCapacityPallets: 5000,
  managerName: "",
  contactPhone: "",
  assignedClients: [],
  status: "Active",
};

export default function WarehouseManagementScreen({ clients = [], onNavigate, pushToast }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const { data, loading, error, reload } = useAsyncData(() => masterService.listWarehouses({}), []);
  const warehouses = data?.data || [];

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (row, e) => {
    e?.stopPropagation();
    setEditing(row);
    setForm({
      name: row.name,
      type: row.type,
      city: row.city,
      state: row.state,
      pincode: row.pincode || "",
      totalCapacityPallets: row.totalCapacityPallets,
      managerName: row.managerName || "",
      contactPhone: row.contactPhone || "",
      assignedClients: (row.assignedClients || []).map((c) => c._id || c),
      status: row.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, totalCapacityPallets: Number(form.totalCapacityPallets) };
      if (editing) {
        await masterService.updateWarehouse(editing._id, payload);
        pushToast?.(`Updated warehouse ${form.name}`);
      } else {
        await masterService.createWarehouse(payload);
        pushToast?.(`Created warehouse ${form.name}`);
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: "warehouseCode", label: "WH ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.warehouseCode}</span> },
    {
      key: "name",
      label: "Warehouse Name & Location",
      render: (r) => (
        <div>
          <div className="font-label text-label-md">{r.name}</div>
          <div className="text-body-sm text-text-secondary">{r.city}, {r.state}</div>
        </div>
      ),
    },
    { key: "type", label: "Type" },
    { key: "totalCapacityPallets", label: "Total Cap.", align: "right", render: (r) => `${formatNumber(r.totalCapacityPallets)} PLT` },
    { key: "usedCapacityPallets", label: "Used Cap.", align: "right", render: (r) => `${formatNumber(r.usedCapacityPallets)} PLT` },
    { key: "available", label: "Available", align: "right", render: (r) => `${formatNumber(Math.max(0, r.totalCapacityPallets - r.usedCapacityPallets))} PLT` },
    {
      key: "assignedClients",
      label: "Assigned Clients",
      sortable: false,
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {(r.assignedClients || []).map((c) => (
            <span key={c._id} className="px-2 py-0.5 rounded bg-primary-soft text-primary font-mono text-[11px]">{c.clientCode}</span>
          ))}
        </div>
      ),
    },
    { key: "managerName", label: "Manager" },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={(e) => openEdit(r, e)} className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary">
            Edit
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate("warehouse-locations");
            }}
            className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary"
          >
            Bins
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Warehouse Management"
        subtitle="Manage multi-client fulfilment hubs, pallet capacities, and site managers"
        actions={
          <button type="button" onClick={openAdd} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
            <span className="material-symbols-outlined text-title-lg">add</span>
            Add Warehouse
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />
      <DataTable columns={columns} rows={warehouses} loading={loading} />

      <Modal open={modalOpen} title={editing ? `Edit Warehouse — ${editing.warehouseCode}` : "Add / Configure Warehouse"} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-label text-label-sm mb-1">Warehouse Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Facility Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md bg-surface">
              <option>Fulfilment Hub</option>
              <option>Cold Chain</option>
              <option>Bonded</option>
              <option>Distribution Centre</option>
              <option>Dark Store</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Total Capacity (Pallets) *</label>
            <input type="number" min={100} required value={form.totalCapacityPallets} onChange={(e) => setForm({ ...form, totalCapacityPallets: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">City *</label>
            <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">State *</label>
            <input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Manager Name</label>
            <input value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md bg-surface">
              <option>Active</option>
              <option>Maintenance</option>
              <option>Inactive</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-label text-label-sm mb-1">Assigned Clients</label>
            <div className="flex flex-wrap gap-2">
              {clients.map((c) => {
                const checked = form.assignedClients.includes(c._id);
                return (
                  <label key={c._id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm((f) => ({
                          ...f,
                          assignedClients: checked ? f.assignedClients.filter((id) => id !== c._id) : [...f.assignedClients, c._id],
                        }))
                      }
                    />
                    <span className="text-body-sm">{c.clientCode} • {c.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-outline-variant font-label text-label-md">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg">{saving ? "Saving..." : "Save Warehouse"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
