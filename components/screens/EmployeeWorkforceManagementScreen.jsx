"use client";
import { useState } from "react";
import { operationsService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal, Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";

export default function EmployeeWorkforceManagementScreen({ warehouseId, warehouses = [], pushToast }) {
  const [createOpen, setCreateOpen] = useState(false);
  const [activeEmp, setActiveEmp] = useState(null);
  const [taskRef, setTaskRef] = useState("PUT-2026-1199");
  const [form, setForm] = useState({ name: "", role: "Picker", warehouseId: "", shift: "Morning (06:00-14:00)", phone: "" });

  const { data, loading, error, reload } = useAsyncData(
    () => operationsService.listEmployees({ warehouseId }),
    [warehouseId]
  );

  const employees = data?.data || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await operationsService.createEmployee({
        ...form,
        warehouseId: form.warehouseId || (warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id),
      });
      pushToast?.(`Added employee ${form.name}`);
      setCreateOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleAssign = async () => {
    if (!activeEmp) return;
    try {
      await operationsService.assignEmployeeTask(activeEmp._id, { taskRef });
      pushToast?.(`Assigned ${taskRef} to ${activeEmp.name}`);
      setActiveEmp(null);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleApproveShift = async (emp) => {
    try {
      await operationsService.approveEmployeeShift(emp._id);
      pushToast?.(`Shift approved for ${emp.name}`);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Employee & Workforce Management"
        subtitle="Manage warehouse floor staff, shift rosters, task allocation, and productivity KPIs"
        actions={
          <button
            type="button"
            onClick={() => {
              setForm((f) => ({ ...f, warehouseId: warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id || "" }));
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-lg">person_add</span>
            Add Employee
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <DataTable
        loading={loading}
        rows={employees}
        columns={[
          { key: "employeeCode", label: "Employee ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.employeeCode}</span> },
          { key: "name", label: "Employee Name", render: (r) => <span className="font-label">{r.name}</span> },
          { key: "role", label: "Role" },
          { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.warehouseCode || "—" },
          { key: "shift", label: "Shift" },
          { key: "phone", label: "Contact" },
          { key: "assignedTasksCount", label: "Assigned", align: "right" },
          { key: "completedTasksCount", label: "Completed", align: "right" },
          { key: "productivityPercent", label: "Productivity", align: "right", render: (r) => <span className="font-semibold text-primary">{r.productivityPercent}%</span> },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          {
            key: "actions",
            label: "Actions",
            sortable: false,
            render: (r) => (
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setActiveEmp(r)} className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary">
                  Assign
                </button>
                <button
                  type="button"
                  disabled={r.shiftApproved}
                  onClick={() => handleApproveShift(r)}
                  className="px-2.5 py-1 rounded border border-outline-variant text-label-sm disabled:opacity-40"
                >
                  {r.shiftApproved ? "Approved" : "Approve Shift"}
                </button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={createOpen} title="Add Warehouse Employee" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-label text-label-sm mb-1">Full Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Role</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {["Receiving Lead", "Put-away Operator", "Picker", "Packer", "Dispatch Coordinator", "QC Inspector", "Barcode Operator", "Inventory Controller"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Warehouse *</label>
            <select required value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.warehouseCode} • {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Shift</label>
            <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option>Morning (06:00-14:00)</option>
              <option>Afternoon (14:00-22:00)</option>
              <option>Night (22:00-06:00)</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Contact Phone *</label>
            <input required placeholder="+91 98..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Save Employee</button>
          </div>
        </form>
      </Modal>

      <Drawer open={Boolean(activeEmp)} title={`${activeEmp?.name || ""} — ${activeEmp?.role || ""}`} subtitle={activeEmp?.employeeCode} onClose={() => setActiveEmp(null)}>
        {activeEmp && (
          <div className="flex flex-col gap-4">
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant text-body-sm">
              Current Task: <strong className="font-mono text-primary">{activeEmp.currentTaskRef || "None"}</strong>
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Assign Operational Task Reference</label>
              <input value={taskRef} onChange={(e) => setTaskRef(e.target.value)} placeholder="e.g. PUT-2026-1194 or PT-2026-9912" className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setActiveEmp(null)} className="px-4 py-2 rounded border border-outline-variant">Close</button>
              <button type="button" onClick={handleAssign} className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Assign Task</button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
