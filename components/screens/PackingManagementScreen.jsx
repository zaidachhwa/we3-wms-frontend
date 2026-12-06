"use client";
import { useState } from "react";
import { outboundService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Code128Barcode from "@/components/common/Code128Barcode";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";

export default function PackingManagementScreen({ clientId, warehouseId, onNavigate, pushToast }) {
  const [selected, setSelected] = useState(null);
  const [cartonCount, setCartonCount] = useState(1);
  const [grossWeightKg, setGrossWeightKg] = useState(12.5);
  const [transporterName, setTransporterName] = useState("Blue Dart Express");
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, error, reload } = useAsyncData(
    () => outboundService.listPackingRecords({ clientId, warehouseId }),
    [clientId, warehouseId]
  );

  const records = data?.data || [];
  const active = selected || records.find((r) => r.status !== "Packed & Sealed") || records[0];

  const handleSeal = async () => {
    if (!active) return;
    setSubmitting(true);
    try {
      const res = await outboundService.completePacking(active._id, {
        cartonCount: Number(cartonCount),
        grossWeightKg: Number(grossWeightKg),
        transporterName,
      });
      pushToast?.(`Sealed ${active.packId} & generated Shipment ${res.data.shipment.shipmentId}`);
      setSelected(null);
      reload();
      onNavigate("dispatch");
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Packing Station Dashboard"
        subtitle="Verify picked items, assign cartons, print shipping labels, and seal outbound consignments"
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <DataTable
            loading={loading}
            rows={records}
            onRowClick={(r) => {
              setSelected(r);
              setCartonCount(r.cartonCount || 1);
              setGrossWeightKg(r.grossWeightKg || 10);
            }}
            columns={[
              { key: "packId", label: "Pack ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.packId}</span> },
              { key: "orderNumber", label: "Order #", render: (r) => <span className="font-mono">{r.orderNumber}</span> },
              { key: "packingStation", label: "Station" },
              { key: "cartonCount", label: "Cartons", align: "right" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
            ]}
          />
        </div>

        <section className="lg:col-span-6 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-4">
          {active ? (
            <>
              <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                <div>
                  <h2 className="font-headline text-title-lg text-primary">Order Verification — {active.orderNumber}</h2>
                  <p className="font-mono text-mono-sm text-text-secondary">{active.packId} • Station {active.packingStation}</p>
                </div>
                <StatusBadge status={active.status} />
              </div>

              <div className="divide-y divide-outline-variant border border-outline-variant rounded">
                {(active.items || []).map((it, idx) => (
                  <div key={idx} className="px-4 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-mono-md text-primary">{it.sku}</div>
                      <div className="text-body-sm text-on-surface-variant">{it.productName}</div>
                    </div>
                    <div className="text-right font-mono text-mono-md">
                      Picked: <strong>{it.pickedQty}</strong> • Verified: <strong className="text-success">{it.verifiedQty || it.pickedQty}</strong>
                    </div>
                  </div>
                ))}
              </div>

              <h3 className="font-headline text-title-md text-primary">Cartonisation & Closure</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-label text-label-sm mb-1">Carton Count</label>
                  <input type="number" min={1} value={cartonCount} onChange={(e) => setCartonCount(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Gross Weight (kg)</label>
                  <input type="number" step="0.1" min={0.1} value={grossWeightKg} onChange={(e) => setGrossWeightKg(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Transporter</label>
                  <input value={transporterName} onChange={(e) => setTransporterName(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-outline-variant">
                <Code128Barcode value={active.cartonBarcodes?.[0] || active.packId} format="50x25mm" title={`Order ${active.orderNumber}`} subtitle={`Station ${active.packingStation}`} />
                {active.status !== "Packed & Sealed" && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSeal}
                    className="px-5 py-2.5 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50"
                  >
                    {submitting ? "Sealing..." : "Complete Packing & Seal"}
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-body-md text-on-surface-variant">No packing tasks in queue.</p>
          )}
        </section>
      </div>
    </div>
  );
}
