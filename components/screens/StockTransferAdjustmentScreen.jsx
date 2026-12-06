"use client";
import { useState } from "react";
import { inventoryService, masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { ConfirmDialog } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDateTime } from "@/utils/format";

export default function StockTransferAdjustmentScreen({ clientId, warehouseId, pushToast }) {
  const [mode, setMode] = useState("transfer");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data: invRes, reload: reloadInv } = useAsyncData(() => inventoryService.listInventory({ clientId, warehouseId }), [clientId, warehouseId]);
  const { data: locRes } = useAsyncData(() => masterService.listLocations({ warehouseId }), [warehouseId]);
  const { data: txnRes, loading, error, reload: reloadTxns } = useAsyncData(
    () => inventoryService.listTransactions({ clientId, warehouseId }),
    [clientId, warehouseId]
  );

  const inventory = invRes?.data || [];
  const locations = locRes?.data || [];
  const txns = (txnRes?.data || []).filter((t) => ["TRANSFER", "ADJUSTMENT_IN", "ADJUSTMENT_OUT", "DAMAGE", "QUARANTINE", "QI_RELEASE"].includes(t.transactionType));

  const [selectedBucketId, setSelectedBucketId] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("INCREASE");
  const [quantity, setQuantity] = useState(10);
  const [reason, setReason] = useState("Bin consolidation / operational adjustment");

  const activeBucket = inventory.find((i) => i._id === selectedBucketId) || inventory[0];

  const handleConfirm = async () => {
    if (!activeBucket) return;
    setSubmitting(true);
    try {
      if (mode === "transfer") {
        const dest = destinationLocationId || locations.find((l) => String(l._id) !== String(activeBucket.locationId?._id))?._id;
        await inventoryService.transfer({
          clientId: activeBucket.clientId?._id || activeBucket.clientId,
          warehouseId: activeBucket.warehouseId?._id || activeBucket.warehouseId,
          productId: activeBucket.productId?._id || activeBucket.productId,
          batchNumber: activeBucket.batchNumber,
          sourceLocationId: activeBucket.locationId?._id || activeBucket.locationId,
          destinationLocationId: dest,
          quantity: Number(quantity),
          remarks: reason,
        });
        pushToast?.(`Transferred ${quantity} units of ${activeBucket.sku}`);
      } else {
        await inventoryService.adjust({
          clientId: activeBucket.clientId?._id || activeBucket.clientId,
          warehouseId: activeBucket.warehouseId?._id || activeBucket.warehouseId,
          locationId: activeBucket.locationId?._id || activeBucket.locationId,
          productId: activeBucket.productId?._id || activeBucket.productId,
          batchNumber: activeBucket.batchNumber,
          adjustmentType,
          quantity: Number(quantity),
          reason,
        });
        pushToast?.(`Posted ${adjustmentType} adjustment of ${quantity} units`);
      }
      setConfirmOpen(false);
      reloadInv();
      reloadTxns();
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Stock Transfer & Adjustment"
        subtitle="Move stock between warehouse bins or post controlled inventory adjustments with full ledger traceability"
      />

      <ErrorBanner message={error} onRetry={reloadTxns} />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMode("transfer")}
          className={`px-4 py-2 rounded font-label text-label-md border ${mode === "transfer" ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant text-on-surface"}`}
        >
          Stock Transfer
        </button>
        <button
          type="button"
          onClick={() => setMode("adjust")}
          className={`px-4 py-2 rounded font-label text-label-md border ${mode === "adjust" ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant text-on-surface"}`}
        >
          Stock Adjustment
        </button>
      </div>

      <section className="bg-surface border border-outline-variant rounded-md p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-2">
          <label className="block font-label text-label-sm mb-1">Source Inventory Bucket (SKU • Bin • Batch • Available)</label>
          <select
            value={activeBucket?._id || ""}
            onChange={(e) => setSelectedBucketId(e.target.value)}
            className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md"
          >
            {inventory.map((i) => (
              <option key={i._id} value={i._id}>
                {i.sku} • {i.locationId?.locationCode} • {i.batchNumber} (Avail: {i.availableQty} | Qrn: {i.quarantinedQty})
              </option>
            ))}
          </select>
        </div>

        {mode === "transfer" ? (
          <div>
            <label className="block font-label text-label-sm mb-1">Destination Bin Location</label>
            <select
              value={destinationLocationId}
              onChange={(e) => setDestinationLocationId(e.target.value)}
              className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md"
            >
              <option value="">Select destination bin...</option>
              {locations
                .filter((l) => String(l.warehouseId?._id || l.warehouseId) === String(activeBucket?.warehouseId?._id || activeBucket?.warehouseId))
                .map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.locationCode} ({l.type})
                  </option>
                ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block font-label text-label-sm mb-1">Adjustment Type</label>
            <select value={adjustmentType} onChange={(e) => setAdjustmentType(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
              <option value="INCREASE">Increase (+ On-Hand)</option>
              <option value="DECREASE">Decrease (- On-Hand)</option>
              <option value="DAMAGE">Mark Damaged</option>
              <option value="QUARANTINE">Move to Quarantine</option>
              <option value="RELEASE_QUARANTINE">Release from Quarantine</option>
            </select>
          </div>
        )}

        <div>
          <label className="block font-label text-label-sm mb-1">Quantity</label>
          <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
        </div>

        <div className="lg:col-span-3">
          <label className="block font-label text-label-sm mb-1">Operational Reason / Reference Note</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant text-body-md" />
        </div>

        <div className="flex items-end">
          <button
            type="button"
            disabled={!activeBucket}
            onClick={() => setConfirmOpen(true)}
            className="w-full px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50"
          >
            {mode === "transfer" ? "Submit Stock Transfer" : "Post Stock Adjustment"}
          </button>
        </div>
      </section>

      <div>
        <h2 className="font-headline text-title-lg text-primary mb-3">Transfer & Adjustment Audit History</h2>
        <DataTable
          loading={loading}
          rows={txns}
          columns={[
            { key: "transactionId", label: "Ref ID", render: (r) => <span className="font-mono text-primary">{r.transactionId}</span> },
            { key: "transactionType", label: "Operation", render: (r) => <StatusBadge status={r.transactionType} /> },
            { key: "sku", label: "Product & Batch", render: (r) => <span className="font-mono">{r.sku} ({r.batchNumber})</span> },
            { key: "route", label: "Route / Bin", render: (r) => <span className="font-mono text-mono-sm">{r.sourceLocationCode || "—"} → {r.destinationLocationCode || "—"}</span> },
            { key: "quantity", label: "Qty / Variance", align: "right" },
            { key: "performedByName", label: "Performed By" },
            { key: "timestamp", label: "Timestamp", render: (r) => formatDateTime(r.timestamp) },
          ]}
        />
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Operation"
        message={
          mode === "transfer"
            ? `Transfer ${quantity} units of ${activeBucket?.sku} from ${activeBucket?.locationId?.locationCode} to selected destination bin?`
            : `Post ${adjustmentType} adjustment of ${quantity} units for ${activeBucket?.sku} at ${activeBucket?.locationId?.locationCode}?`
        }
        confirmLabel="Confirm & Post"
        tone="orange"
        loading={submitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
