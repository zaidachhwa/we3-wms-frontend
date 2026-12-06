"use client";
import { useState } from "react";
import { masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { downloadTextFile, formatNumber } from "@/utils/format";

const EMPTY_FORM = {
  name: "",
  legalName: "",
  gstin: "",
  pan: "",
  contactPerson: "",
  email: "",
  phone: "",
  city: "",
  state: "",
  pincode: "",
  billingCycle: "Monthly",
  creditDays: 30,
  assignedWarehouses: [],
  status: "Active",
};

export default function ClientManagementScreen({ warehouses = [], onOpenClientProfile, pushToast, globalSearch }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const effectiveSearch = search || globalSearch || "";
  const { data, loading, error, reload } = useAsyncData(
    () => masterService.listClients({ search: effectiveSearch, status: statusFilter }),
    [effectiveSearch, statusFilter]
  );

  const clients = data?.data || [];

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (row, e) => {
    e?.stopPropagation();
    setEditing(row);
    setForm({
      name: row.name || "",
      legalName: row.legalName || "",
      gstin: row.gstin || "",
      pan: row.pan || "",
      contactPerson: row.contactPerson || "",
      email: row.email || "",
      phone: row.phone || "",
      city: row.address?.city || "",
      state: row.address?.state || "",
      pincode: row.address?.pincode || "",
      billingCycle: row.billingCycle || "Monthly",
      creditDays: row.creditDays || 30,
      assignedWarehouses: (row.assignedWarehouses || []).map((w) => w._id || w),
      status: row.status || "Active",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        legalName: form.legalName,
        gstin: form.gstin,
        pan: form.pan,
        contactPerson: form.contactPerson,
        email: form.email,
        phone: form.phone,
        address: { city: form.city, state: form.state, pincode: form.pincode, country: "India" },
        billingCycle: form.billingCycle,
        creditDays: Number(form.creditDays),
        assignedWarehouses: form.assignedWarehouses,
        status: form.status,
      };
      if (editing) {
        await masterService.updateClient(editing._id, payload);
        pushToast?.(`Updated client ${form.name}`);
      } else {
        await masterService.createClient(payload);
        pushToast?.(`Created client ${form.name}`);
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (row, e) => {
    e.stopPropagation();
    const next = row.status === "Active" ? "Inactive" : "Active";
    try {
      await masterService.updateClient(row._id, { status: next });
      pushToast?.(`${row.name} marked ${next}`);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleExport = async () => {
    try {
      const csv = await masterService.exportClientsCsv({ search: effectiveSearch, status: statusFilter });
      downloadTextFile("we3-clients.csv", csv);
      pushToast?.("Exported clients CSV");
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const columns = [
    { key: "clientCode", label: "Client ID", render: (r) => <span className="font-mono text-mono-md text-primary font-semibold">{r.clientCode}</span> },
    {
      key: "name",
      label: "Client Name",
      render: (r) => (
        <div>
          <div className="font-label text-label-md text-on-surface">{r.name}</div>
          <div className="font-mono text-[11px] text-text-secondary">GSTIN: {r.gstin}</div>
        </div>
      ),
    },
    { key: "contactPerson", label: "Contact Person" },
    {
      key: "email",
      label: "Email / Phone",
      render: (r) => (
        <div>
          <div className="text-body-sm">{r.email}</div>
          <div className="text-body-sm text-text-secondary">{r.phone}</div>
        </div>
      ),
    },
    {
      key: "assignedWarehouses",
      label: "Assigned Warehouses",
      sortable: false,
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {(r.assignedWarehouses || []).map((w) => (
            <span key={w._id} className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant font-mono text-[11px]">
              {w.warehouseCode}
            </span>
          ))}
        </div>
      ),
    },
    { key: "activeSkus", label: "Active SKUs", align: "right", render: (r) => formatNumber(r.activeSkus) },
    { key: "totalInventory", label: "Total Inventory", align: "right", render: (r) => formatNumber(r.totalInventory) },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => openEdit(r, e)}
            className="px-2.5 py-1 rounded border border-outline-variant text-label-sm font-label hover:border-primary"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={(e) => toggleStatus(r, e)}
            className="px-2.5 py-1 rounded border border-outline-variant text-label-sm font-label hover:border-primary"
          >
            {r.status === "Active" ? "Deactivate" : "Activate"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Client Management"
        subtitle="Onboard 3PL client organisations, GSTIN profiles, and warehouse assignments"
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-title-md">download</span>
              Export CSV
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
            >
              <span className="material-symbols-outlined text-title-lg">add</span>
              Add New Client
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="bg-surface border border-outline-variant rounded-md p-3 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search client code, name, GSTIN..."
          className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-outline-variant text-body-md focus:border-primary focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={clients}
        loading={loading}
        onRowClick={(r) => onOpenClientProfile?.(r._id)}
      />

      <Modal
        open={modalOpen}
        title={editing ? `Edit Client — ${editing.clientCode}` : "Add New Client Organisation"}
        subtitle="Configure Indian GSTIN compliance and assigned 3PL warehouses"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-label text-label-sm mb-1">Client Organisation Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">GSTIN *</label>
            <input required value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} placeholder="27AABCA8921K1Z5" className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">PAN</label>
            <input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Contact Person *</label>
            <input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Phone *</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">City</label>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">State</label>
            <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Billing Cycle</label>
            <select value={form.billingCycle} onChange={(e) => setForm({ ...form, billingCycle: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md bg-surface">
              <option>Monthly</option>
              <option>Bi-Weekly</option>
              <option>Weekly</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-label text-label-sm mb-1">Assigned Warehouses</label>
            <div className="flex flex-wrap gap-2">
              {warehouses.map((w) => {
                const checked = form.assignedWarehouses.includes(w._id);
                return (
                  <label key={w._id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm((f) => ({
                          ...f,
                          assignedWarehouses: checked
                            ? f.assignedWarehouses.filter((id) => id !== w._id)
                            : [...f.assignedWarehouses, w._id],
                        }))
                      }
                    />
                    <span className="font-body text-body-sm">{w.warehouseCode} — {w.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-outline-variant font-label text-label-md">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50">
              {saving ? "Saving..." : "Save Client Configuration"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
