"use client";
import { useState } from "react";
import { outboundService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate, formatDateTime } from "@/utils/format";

export default function DispatchTransportationScreen({ clientId, warehouseId, pushToast }) {
  const [active, setActive] = useState(null);
  const [form, setForm] = useState({ transporterName: "", vehicleNumber: "", driverName: "", ewayBillNumber: "", status: "In Transit" });
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, error, reload } = useAsyncData(
    () => outboundService.listShipments({ clientId, warehouseId }),
    [clientId, warehouseId]
  );

  const shipments = data?.data || [];

  const openDrawer = (shp) => {
    setActive(shp);
    setForm({
      transporterName: shp.transporterName || "",
      vehicleNumber: shp.vehicleNumber || "",
      driverName: shp.driverName || "",
      ewayBillNumber: shp.ewayBillNumber || "",
      status: shp.status === "Ready for Dispatch" ? "In Transit" : "Delivered",
    });
  };

  const handleHandover = async (e) => {
    e.preventDefault();
    if (!active) return;
    setSubmitting(true);
    try {
      await outboundService.handoverShipment(active._id, form);
      pushToast?.(`Shipment ${active.shipmentId} updated to ${form.status}`);
      setActive(null);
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
        title="Dispatch & Transportation"
        subtitle="Manage carrier handover, vehicle manifests, E-Way bills, and live shipment tracking"
      />

      <ErrorBanner message={error} onRetry={reload} />

      <DataTable
        loading={loading}
        rows={shipments}
        onRowClick={openDrawer}
        columns={[
          { key: "shipmentId", label: "Shipment ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.shipmentId}</span> },
          { key: "orderNumber", label: "Order Number", render: (r) => <span className="font-mono">{r.orderNumber}</span> },
          { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "—" },
          { key: "cartons", label: "Cartons", align: "right" },
          { key: "transporterName", label: "Transporter" },
          { key: "vehicleNumber", label: "Vehicle", render: (r) => <span className="font-mono text-mono-sm">{r.vehicleNumber}</span> },
          { key: "trackingNumber", label: "Tracking Number", render: (r) => <span className="font-mono text-mono-sm">{r.trackingNumber}</span> },
          { key: "dispatchDate", label: "Dispatch Date", render: (r) => formatDate(r.dispatchDate) },
          { key: "status", label: "Delivery Status", render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Drawer open={Boolean(active)} title={active?.shipmentId || ""} subtitle={`Order ${active?.orderNumber || ""} • AWB ${active?.trackingNumber || ""}`} onClose={() => setActive(null)}>
        {active && (
          <div className="flex flex-col gap-5">
            <form onSubmit={handleHandover} className="flex flex-col gap-3">
              <div>
                <label className="block font-label text-label-sm mb-1">Transporter / Carrier</label>
                <input value={form.transporterName} onChange={(e) => setForm({ ...form, transporterName: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-label text-label-sm mb-1">Vehicle Number</label>
                  <input value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Driver Name</label>
                  <input value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-label text-label-sm mb-1">E-Way Bill Number</label>
                  <input value={form.ewayBillNumber} onChange={(e) => setForm({ ...form, ewayBillNumber: e.target.value })} placeholder="EWB-..." className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Next Milestone Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
                    <option>Handed Over</option>
                    <option>In Transit</option>
                    <option>Out for Delivery</option>
                    <option>Delivered</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setActive(null)} className="px-4 py-2 rounded border border-outline-variant">Close</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg">
                  {submitting ? "Updating..." : "Confirm Handover"}
                </button>
              </div>
            </form>

            <div className="border-t border-outline-variant pt-4">
              <h3 className="font-headline text-title-md text-primary mb-3">Tracking Events</h3>
              <div className="space-y-3">
                {(active.trackingEvents || []).map((ev, i) => (
                  <div key={i} className="p-3 rounded bg-surface-container-low border border-outline-variant">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-primary">{ev.status}</span>
                      <span className="font-mono text-mono-sm text-text-secondary">{formatDateTime(ev.timestamp)}</span>
                    </div>
                    <div className="text-body-sm text-on-surface-variant">{ev.location} — {ev.remarks}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
