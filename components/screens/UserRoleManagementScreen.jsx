"use client";
import { useState } from "react";
import { adminService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDateTime } from "@/utils/format";

const ALL_ROLES = [
  "Super Admin",
  "Operations Head",
  "Warehouse Manager",
  "Inventory Manager",
  "Inbound Operator",
  "Outbound Operator",
  "Barcode Operator",
  "Finance Manager",
  "Client Admin",
  "Client Staff",
  "Auditor",
];

export default function UserRoleManagementScreen({ clients = [], warehouses = [], pushToast }) {
  const [tab, setTab] = useState("users");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "Inventory Manager", clientIds: [], warehouseIds: [] });

  const { data, loading, error, reload } = useAsyncData(() => adminService.listUsers({}), []);
  const users = data?.data || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminService.createUser(form);
      pushToast?.(`Created user ${form.name} (${form.role})`);
      setInviteOpen(false);
      setForm({ name: "", email: "", password: "", role: "Inventory Manager", clientIds: [], warehouseIds: [] });
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const toggleStatus = async (u) => {
    const next = u.status === "Active" ? "Suspended" : "Active";
    try {
      await adminService.updateUser(u._id, { status: next });
      pushToast?.(`User ${u.name} ${next}`);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="User & Role Management"
        subtitle="Control 11-role RBAC permissions, client data isolation, and warehouse access scopes"
        actions={
          <button type="button" onClick={() => setInviteOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
            <span className="material-symbols-outlined text-title-lg">person_add</span>
            Invite User
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="flex gap-2">
        <button type="button" onClick={() => setTab("users")} className={`px-4 py-2 rounded border font-label text-label-md ${tab === "users" ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant"}`}>
          Users Directory ({users.length})
        </button>
        <button type="button" onClick={() => setTab("matrix")} className={`px-4 py-2 rounded border font-label text-label-md ${tab === "matrix" ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant"}`}>
          Role Permission Matrix (11 Roles)
        </button>
      </div>

      {tab === "users" ? (
        <DataTable
          loading={loading}
          rows={users}
          columns={[
            { key: "userCode", label: "User ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.userCode}</span> },
            { key: "name", label: "Name", render: (r) => <span className="font-label">{r.name}</span> },
            { key: "email", label: "Email", render: (r) => <span className="font-mono text-mono-sm">{r.email}</span> },
            { key: "role", label: "Role" },
            { key: "clientIds", label: "Client Access", render: (r) => (r.clientIds?.length ? r.clientIds.map((c) => c.clientCode).join(", ") : "All Clients") },
            { key: "warehouseIds", label: "Warehouse Access", render: (r) => (r.warehouseIds?.length ? r.warehouseIds.map((w) => w.warehouseCode).join(", ") : "All Hubs") },
            { key: "lastLoginAt", label: "Last Login", render: (r) => formatDateTime(r.lastLoginAt) },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "actions",
              label: "Actions",
              sortable: false,
              render: (r) => (
                <button type="button" onClick={() => toggleStatus(r)} className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary">
                  {r.status === "Active" ? "Suspend" : "Activate"}
                </button>
              ),
            },
          ]}
        />
      ) : (
        <div className="bg-surface border border-outline-variant rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase">Role</th>
                <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase">Scope</th>
                <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase">Core Modules</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-body-sm">
              {[
                { role: "Super Admin", scope: "Global", mods: "All 23 WMS Modules, Users, Settings" },
                { role: "Operations Head", scope: "Global", mods: "All Operational, Finance & Admin Modules" },
                { role: "Warehouse Manager", scope: "Assigned Hubs", mods: "Warehouses, Locations, Inventory, Inbound, Outbound, Workforce" },
                { role: "Inventory Manager", scope: "Assigned Hubs", mods: "Inventory, Ledger, Transfers, Adjustments, Cycle Count, QC" },
                { role: "Inbound Operator", scope: "Assigned Hubs", mods: "ASN, GRN Receiving, Quality Inspection, Put-away, Barcodes" },
                { role: "Outbound Operator", scope: "Assigned Hubs", mods: "Orders, Picking, Packing, Dispatch, Returns, Barcodes" },
                { role: "Barcode Operator", scope: "Assigned Hubs", mods: "Code 128 Generation, Printing, Mobile Scanner, Packing" },
                { role: "Finance Manager", scope: "Global", mods: "Billing, Rate Cards, GST Invoicing, Clients, Reports & MIS" },
                { role: "Client Admin", scope: "Assigned Client", mods: "Client Orders, Products, Inventory, Inbound ASNs, Invoices, Reports" },
                { role: "Client Staff", scope: "Assigned Client", mods: "Client Products, Inventory, Order Creation & Tracking" },
                { role: "Auditor", scope: "Read-Only Audit", mods: "All Operational Views, Security & Audit Logs, MIS Reports" },
              ].map((m) => (
                <tr key={m.role}>
                  <td className="px-4 py-3 font-label text-primary">{m.role}</td>
                  <td className="px-4 py-3">{m.scope}</td>
                  <td className="px-4 py-3 text-on-surface-variant">{m.mods}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={inviteOpen} title="Invite / Configure User Access" onClose={() => setInviteOpen(false)}>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Full Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Work Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Initial Password *</label>
            <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">WMS Role *</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface">
              {ALL_ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Restrict to Clients (Optional)</label>
            <div className="flex flex-col gap-1 max-h-28 overflow-y-auto p-2 border border-outline-variant rounded">
              {clients.map((c) => (
                <label key={c._id} className="inline-flex items-center gap-2 text-body-sm">
                  <input
                    type="checkbox"
                    checked={form.clientIds.includes(c._id)}
                    onChange={() =>
                      setForm((f) => ({
                        ...f,
                        clientIds: f.clientIds.includes(c._id) ? f.clientIds.filter((i) => i !== c._id) : [...f.clientIds, c._id],
                      }))
                    }
                  />
                  <span>{c.clientCode} • {c.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Restrict to Warehouses (Optional)</label>
            <div className="flex flex-col gap-1 max-h-28 overflow-y-auto p-2 border border-outline-variant rounded">
              {warehouses.map((w) => (
                <label key={w._id} className="inline-flex items-center gap-2 text-body-sm">
                  <input
                    type="checkbox"
                    checked={form.warehouseIds.includes(w._id)}
                    onChange={() =>
                      setForm((f) => ({
                        ...f,
                        warehouseIds: f.warehouseIds.includes(w._id) ? f.warehouseIds.filter((i) => i !== w._id) : [...f.warehouseIds, w._id],
                      }))
                    }
                  />
                  <span>{w.warehouseCode} • {w.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setInviteOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Send Invite & Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
