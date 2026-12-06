"use client";
import { useState, useEffect } from "react";
import { inboundService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDateTime } from "@/utils/format";

export default function GoodsReceivingGrnScreen({ selectedId, clientId, warehouseId, onNavigate, pushToast }) {
  const { data: asnRes, reload: reloadAsns } = useAsyncData(
    () => inboundService.listAsns({ clientId, warehouseId }),
    [clientId, warehouseId]
  );
  const { data: grnRes, loading, error, reload: reloadGrns } = useAsyncData(
    () => inboundService.listGrns({ clientId, warehouseId }),
    [clientId, warehouseId]
  );

  const asns = asnRes?.data || [];
  const grns = grnRes?.data || [];

  const [asnId, setAsnId] = useState(selectedId || "");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [lrNumber, setLrNumber] = useState("");
  const [lines, setLines] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const activeAsn = asns.find((a) => a._id === asnId) || asns.find((a) => a.status !== "GRN Completed") || asns[0];

  useEffect(() => {
    if (selectedId) setAsnId(selectedId);
  }, [selectedId]);

  useEffect(() => {
    if (activeAsn) {
      setVehicleNumber(activeAsn.vehicleNumber || "");
      setLines(
        (activeAsn.items || []).map((i) => ({
          productId: i.productId,
          sku: i.sku,
          productName: i.productName,
          batchNumber: i.batchNumber || "DEFAULT",
          expiryDate: i.expiryDate || null,
          expectedQty: i.expectedQty,
          receivedQty: i.expectedQty,
          damagedQty: 0,
        }))
      );
    }
  }, [activeAsn?._id]);

  const handleSubmitGrn = async (isDraft = false) => {
    if (!activeAsn) return;
    setSubmitting(true);
    try {
      const res = await inboundService.createGrn({
        asnId: activeAsn._id,
        vehicleNumber,
        lrNumber,
        isDraft,
        items: lines.map((l) => ({
          ...l,
          receivedQty: Number(l.receivedQty),
          damagedQty: Number(l.damagedQty),
        })),
      });
      pushToast?.(isDraft ? `Saved draft GRN ${res.data.grnNumber}` : `Generated GRN ${res.data.grnNumber} & queued QC`);
      reloadAsns();
      reloadGrns();
      if (!isDraft) onNavigate("quality-inspection");
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Goods Receiving & GRN"
        subtitle="Verify dock unloading against ASN, record short/excess/damaged counts, and generate GRN"
        actions={
          <>
            <button type="button" disabled={!activeAsn || submitting} onClick={() => handleSubmitGrn(true)} className="px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary disabled:opacity-50">
              Save Draft
            </button>
            <button type="button" disabled={!activeAsn || submitting} onClick={() => handleSubmitGrn(false)} className="px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50">
              {submitting ? "Posting..." : "Generate GRN"}
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={reloadGrns} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-3">
          <h2 className="font-headline text-title-lg text-primary">ASN Details</h2>
          <select value={activeAsn?._id || ""} onChange={(e) => setAsnId(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
            {asns.map((a) => (
              <option key={a._id} value={a._id}>
                {a.asnNumber} • {a.supplierName} ({a.status})
              </option>
            ))}
          </select>
          {activeAsn && (
            <div className="grid grid-cols-2 gap-3 text-body-sm pt-2">
              <div><span className="text-text-secondary block">Client</span><strong>{activeAsn.clientId?.name}</strong></div>
              <div><span className="text-text-secondary block">Warehouse</span><strong>{activeAsn.warehouseId?.name}</strong></div>
              <div><span className="text-text-secondary block">PO Ref</span><span className="font-mono">{activeAsn.poReference || "—"}</span></div>
              <div><span className="text-text-secondary block">Status</span><StatusBadge status={activeAsn.status} /></div>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-3">
          <h2 className="font-headline text-title-lg text-primary">Supplier & Transport</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-label text-label-sm mb-1">Supplier</label>
              <input readOnly value={activeAsn?.supplierName || ""} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface-container-low text-body-md" />
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Vehicle Number</label>
              <input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">LR / Consignment #</label>
              <input value={lrNumber} onChange={(e) => setLrNumber(e.target.value)} placeholder="LR-2026-..." className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
            </div>
          </div>
        </section>
      </div>

      {/* Receiving Lines Table */}
      <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
        <div className="px-5 py-3 border-b border-outline-variant flex items-center justify-between">
          <h3 className="font-headline text-title-md text-primary">Receiving Verification Lines</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase">Product</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase">SKU</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase text-right">Expected</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase text-right">Received Qty</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase text-right">Short</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase text-right">Excess</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase text-right">Damaged Qty</th>
                <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase text-right">Accepted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {lines.map((l, idx) => {
                const rec = Number(l.receivedQty || 0);
                const dmg = Number(l.damagedQty || 0);
                const short = Math.max(0, l.expectedQty - rec);
                const excess = Math.max(0, rec - l.expectedQty);
                const accepted = Math.max(0, rec - dmg);
                return (
                  <tr key={l.sku + idx}>
                    <td className="px-4 py-2.5 text-body-md">{l.productName}</td>
                    <td className="px-4 py-2.5 font-mono text-mono-md text-primary">{l.sku}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{l.expectedQty}</td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={l.receivedQty}
                        onChange={(e) => {
                          const next = [...lines];
                          next[idx].receivedQty = e.target.value;
                          setLines(next);
                        }}
                        className="w-24 px-2 py-1 rounded border border-outline-variant text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-warning">{short}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-info">{excess}</td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={l.damagedQty}
                        onChange={(e) => {
                          const next = [...lines];
                          next[idx].damagedQty = e.target.value;
                          setLines(next);
                        }}
                        className="w-20 px-2 py-1 rounded border border-outline-variant text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-success">{accepted}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="font-headline text-title-lg text-primary mb-3">Recent GRN Records</h2>
        <DataTable
          loading={loading}
          rows={grns}
          columns={[
            { key: "grnNumber", label: "GRN Number", render: (r) => <span className="font-mono text-primary font-semibold">{r.grnNumber}</span> },
            { key: "asnNumber", label: "ASN", render: (r) => <span className="font-mono">{r.asnNumber}</span> },
            { key: "clientId", label: "Client", render: (r) => r.clientId?.name || "—" },
            { key: "receivingLocationId", label: "Dock", render: (r) => <span className="font-mono">{r.receivingLocationId?.locationCode}</span> },
            { key: "receivedByName", label: "Received By" },
            { key: "receivedAt", label: "Received At", render: (r) => formatDateTime(r.receivedAt) },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </div>
    </div>
  );
}
