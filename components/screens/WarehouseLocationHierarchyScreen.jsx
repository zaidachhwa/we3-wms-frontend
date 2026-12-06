"use client";
import { useState } from "react";
import { masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatNumber } from "@/utils/format";

export default function WarehouseLocationHierarchyScreen({ warehouseId, warehouses = [], clients = [], pushToast }) {
  const [zoneFilter, setZoneFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    warehouseId: warehouses[0]?._id || "",
    locationCode: "",
    zone: "Z01",
    aisle: "A01",
    rack: "R01",
    level: "L01",
    bin: "B03",
    type: "Storage Bin",
    storageCondition: "Ambient",
    clientId: "",
    capacityUnits: 1500,
  });

  const { data, loading, error, reload } = useAsyncData(
    () => masterService.listLocations({ warehouseId, zone: zoneFilter, type: typeFilter }),
    [warehouseId, zoneFilter, typeFilter]
  );

  const locations = data?.data || [];
  const zones = [...new Set(locations.map((l) => l.zone))];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await masterService.createLocation({
        ...form,
        warehouseId: form.warehouseId || warehouses[0]?._id,
        clientId: form.clientId || null,
        capacityUnits: Number(form.capacityUnits),
      });
      pushToast?.(`Created location ${form.locationCode}`);
      setModalOpen(false);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const toggleStatus = async (row) => {
    const next = row.status === "Active" ? "Blocked" : "Active";
    try {
      await masterService.updateLocation(row._id, { status: next });
      pushToast?.(`Location ${row.locationCode} set to ${next}`);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Warehouse Location Hierarchy"
        subtitle="Manage Warehouse → Zone → Aisle → Rack → Level → Bin topology and capacity"
        actions={
          <button
            type="button"
            onClick={() => {
              setForm((f) => ({ ...f, warehouseId: warehouseId !== "ALL" ? warehouseId : warehouses[0]?._id || "" }));
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-lg">add</span>
            Add Location
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Location Tree Explorer */}
        <aside className="lg:col-span-3 bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3">
          <h2 className="font-headline text-title-md text-primary">Location Tree Explorer</h2>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setZoneFilter("ALL")}
              className={`px-3 py-2 rounded text-left font-label text-label-md ${zoneFilter === "ALL" ? "bg-primary text-on-primary" : "hover:bg-surface-container-low"}`}
            >
              All Zones ({locations.length})
            </button>
            {["RCV", "Z01", "Z02", "STG", "QRN", "DSP", ...zones.filter((z) => !["RCV", "Z01", "Z02", "STG", "QRN", "DSP"].includes(z))].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoneFilter(z)}
                className={`px-3 py-2 rounded text-left font-mono text-mono-md flex items-center justify-between ${
                  zoneFilter === z ? "bg-primary-soft text-primary font-semibold" : "hover:bg-surface-container-low text-on-surface"
                }`}
              >
                <span>Zone {z}</span>
                <span className="text-body-sm text-text-secondary">{locations.filter((l) => l.zone === z).length}</span>
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-outline-variant">
            <label className="block font-label text-label-sm mb-1 text-text-secondary">Filter by Location Type</label>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-outline-variant text-body-sm bg-surface">
              <option value="ALL">All Types</option>
              <option>Receiving Dock</option>
              <option>Storage Bin</option>
              <option>Pick Face</option>
              <option>Staging</option>
              <option>Quarantine</option>
              <option>Dispatch Dock</option>
            </select>
          </div>
        </aside>

        {/* Location Table */}
        <div className="lg:col-span-9">
          <DataTable
            loading={loading}
            rows={locations}
            columns={[
              { key: "locationCode", label: "Location Code", render: (r) => <span className="font-mono text-primary font-semibold">{r.locationCode}</span> },
              { key: "warehouseId", label: "WH", render: (r) => r.warehouseId?.warehouseCode || "—" },
              { key: "type", label: "Type" },
              { key: "storageCondition", label: "Condition" },
              { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "Shared" },
              {
                key: "occupiedUnits",
                label: "Utilisation (Occ / Cap)",
                align: "right",
                render: (r) => (
                  <span className="font-mono text-mono-sm tabular-nums">
                    {formatNumber(r.occupiedUnits)} / {formatNumber(r.capacityUnits)}
                  </span>
                ),
              },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "action",
                label: "Action",
                sortable: false,
                render: (r) => (
                  <button type="button" onClick={() => toggleStatus(r)} className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary">
                    {r.status === "Active" ? "Deactivate" : "Activate"}
                  </button>
                ),
              },
            ]}
          />
        </div>
      </div>

      <Modal open={modalOpen} title="Add Warehouse Bin / Location" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Warehouse *</label>
            <select required value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.warehouseCode} • {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Location Code *</label>
            <input required placeholder="WH01-Z01-R03-B01" value={form.locationCode} onChange={(e) => setForm({ ...form, locationCode: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Zone *</label>
            <input required value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option>Storage Bin</option>
              <option>Pick Face</option>
              <option>Receiving Dock</option>
              <option>Staging</option>
              <option>Quarantine</option>
              <option>Dispatch Dock</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Storage Condition</label>
            <select value={form.storageCondition} onChange={(e) => setForm({ ...form, storageCondition: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option>Ambient</option>
              <option>Temperature Controlled</option>
              <option>Cold Storage</option>
              <option>High Value</option>
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Dedicated Client (Optional)</label>
            <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option value="">Shared</option>
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientCode} • {c.name}</option>)}
            </select>
          </div>
          <div className="col-span-2 flex justify-end gap-2 pt-3 border-t border-outline-variant">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Save Location</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
