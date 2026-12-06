"use client";
import { useState } from "react";
import { operationsService, masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Code128Barcode from "@/components/common/Code128Barcode";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";

const BARCODE_TYPES = ["Product", "Location", "Pallet/HU", "Carton", "Batch", "Serial"];
const LABEL_FORMATS = ["50x25mm", "50x30mm", "100x50mm"];

export default function BarcodeLabelManagementScreen({ clientId, warehouseId, pushToast }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [barcodeType, setBarcodeType] = useState("Product");
  const [labelFormat, setLabelFormat] = useState("50x25mm");
  const [productId, setProductId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [batchNumber, setBatchNumber] = useState("BCH-2601");
  const [printQty, setPrintQty] = useState(1);
  const [count, setCount] = useState(1);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [bulkQueue, setBulkQueue] = useState([]);

  const { data, loading, error, reload } = useAsyncData(
    () => operationsService.listBarcodes({ clientId, barcodeType: typeFilter, search }),
    [clientId, typeFilter, search]
  );
  const { data: prodRes } = useAsyncData(() => masterService.listProducts({ clientId }), [clientId]);
  const { data: locRes } = useAsyncData(() => masterService.listLocations({ warehouseId }), [warehouseId]);

  const barcodes = data?.data || [];
  const products = prodRes?.data || [];
  const locations = locRes?.data || [];
  const activePreview = previewDoc || barcodes[0];

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      const res = await operationsService.generateBarcodes({
        barcodeType,
        labelFormat,
        clientId: clientId !== "ALL" ? clientId : undefined,
        warehouseId: warehouseId !== "ALL" ? warehouseId : undefined,
        productId: ["Product", "Batch", "Serial"].includes(barcodeType) ? productId || products[0]?._id : null,
        locationId: barcodeType === "Location" ? locationId || locations[0]?._id : null,
        batchNumber,
        printQty: Number(printQty),
        count: Number(count),
      });
      const created = res.data || [];
      setPreviewDoc(created[0]);
      setBulkQueue(created);
      pushToast?.(`Generated ${created.length} Code 128 ${barcodeType} label(s)`);
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handlePrint = async (doc, reprint = false) => {
    if (!doc) return;
    try {
      setPreviewDoc(doc);
      await operationsService.printBarcode(doc._id, { reprint });
      pushToast?.(`${reprint ? "Reprinted" : "Printed"} ${doc.barcodeValue} (${doc.labelFormat})`);
      reload();
      setTimeout(() => window.print(), 150);
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleBulkPrint = async () => {
    const targets = bulkQueue.length > 0 ? bulkQueue : barcodes.slice(0, 4);
    if (targets.length === 0) return;
    setBulkQueue(targets);
    for (const doc of targets) {
      await operationsService.printBarcode(doc._id, { reprint: false }).catch(() => {});
    }
    pushToast?.(`Sent ${targets.length} labels to thermal print queue`);
    reload();
    setTimeout(() => window.print(), 150);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Barcode & Label Management Centre"
        subtitle="Generate unique Code 128 labels for Products, Locations, Pallets/HU, Cartons, Batches, and Serials"
        actions={
          <>
            <button type="button" onClick={handleBulkPrint} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary">
              <span className="material-symbols-outlined text-title-md">print</span>
              Bulk Print ({bulkQueue.length || Math.min(4, barcodes.length)})
            </button>
            <button
              type="button"
              disabled={!activePreview}
              onClick={() => handlePrint(activePreview, false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-md">print</span>
              Individual Print
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Barcode Generation Form */}
        <section className="lg:col-span-6 bg-surface border border-outline-variant rounded-md p-5 no-print">
          <h2 className="font-headline text-title-lg text-primary mb-3">Barcode Generation Form</h2>
          <form onSubmit={handleGenerate} className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-1.5">
              {BARCODE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setBarcodeType(t)}
                  className={`px-3 py-1.5 rounded border font-label text-label-sm ${
                    barcodeType === t ? "bg-primary text-on-primary border-primary" : "bg-surface-container-low border-outline-variant text-on-surface"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-label text-label-sm mb-1">Label Template Format</label>
                <select value={labelFormat} onChange={(e) => setLabelFormat(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface font-mono text-body-md">
                  {LABEL_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">Symbology</label>
                <input readOnly value="Code 128 (GS1 / ISO-15417)" className="w-full px-3 py-2 rounded border border-outline-variant bg-surface-container-low text-body-md" />
              </div>

              {["Product", "Batch", "Serial"].includes(barcodeType) && (
                <div className="sm:col-span-2">
                  <label className="block font-label text-label-sm mb-1">Product / SKU</label>
                  <select value={productId || products[0]?._id || ""} onChange={(e) => setProductId(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
                    {products.map((p) => <option key={p._id} value={p._id}>{p.sku} • {p.name}</option>)}
                  </select>
                </div>
              )}

              {barcodeType === "Location" && (
                <div className="sm:col-span-2">
                  <label className="block font-label text-label-sm mb-1">Warehouse Bin Location</label>
                  <select value={locationId || locations[0]?._id || ""} onChange={(e) => setLocationId(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-md">
                    {locations.map((l) => <option key={l._id} value={l._id}>{l.locationCode} ({l.zone} • {l.type})</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-label text-label-sm mb-1">Batch Number</label>
                <input value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant font-mono text-body-md" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-label text-label-sm mb-1">Unique Codes</label>
                  <input type="number" min={1} max={25} value={count} onChange={(e) => setCount(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Copies Each</label>
                  <input type="number" min={1} max={100} value={printQty} onChange={(e) => setPrintQty(e.target.value)} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
                </div>
              </div>
            </div>

            <button type="submit" className="w-full py-2.5 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
              Generate {barcodeType} Barcode
            </button>
          </form>
        </section>

        {/* Live Label Preview */}
        <section className="lg:col-span-6 bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3 no-print">
            <h2 className="font-headline text-title-lg text-primary">Barcode Label Preview</h2>
            {activePreview && <StatusBadge status={activePreview.barcodeType} />}
          </div>

          <div className="flex-1 flex flex-wrap items-center justify-center gap-4 p-6 rounded bg-surface-container-low border border-dashed border-outline">
            {activePreview ? (
              <Code128Barcode
                value={activePreview.barcodeValue}
                format={activePreview.labelFormat || labelFormat}
                title={activePreview.labelTitle}
                subtitle={activePreview.labelSubtitle}
              />
            ) : (
              <p className="text-body-md text-on-surface-variant">Generate or select a barcode row to preview Code 128 label.</p>
            )}
          </div>

          {bulkQueue.length > 1 && (
            <div className="mt-4 pt-3 border-t border-outline-variant">
              <div className="font-label text-label-sm text-text-secondary mb-2">Bulk Print Sheet Preview ({bulkQueue.length} labels)</div>
              <div className="flex flex-wrap gap-3">
                {bulkQueue.map((b) => (
                  <Code128Barcode key={b._id} value={b.barcodeValue} format={b.labelFormat} title={b.labelTitle} subtitle={b.labelSubtitle} />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Print Queue & History */}
      <div className="no-print">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="font-headline text-title-lg text-primary">Print Queue, Reprint Authorisation & Print History</h2>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search barcode value or SKU..."
              className="px-3 py-1.5 rounded border border-outline-variant text-body-sm"
            />
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-body-sm">
              <option value="ALL">All Types</option>
              {BARCODE_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <DataTable
          loading={loading}
          rows={barcodes}
          onRowClick={(r) => setPreviewDoc(r)}
          columns={[
            { key: "jobId", label: "Job ID", render: (r) => <span className="font-mono text-primary">{r.jobId}</span> },
            { key: "barcodeType", label: "Type" },
            { key: "barcodeValue", label: "Barcode Value", render: (r) => <span className="font-mono font-semibold">{r.barcodeValue}</span> },
            { key: "labelFormat", label: "Template", render: (r) => <span className="font-mono text-mono-sm">{r.labelFormat}</span> },
            { key: "printQty", label: "Qty", align: "right" },
            { key: "printCount", label: "Printed", align: "right" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "action",
              label: "Action",
              sortable: false,
              render: (r) => (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrint(r, true);
                  }}
                  className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary"
                >
                  Authorised Reprint
                </button>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
