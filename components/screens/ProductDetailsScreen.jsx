"use client";
import { useState } from "react";
import { masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import StatusBadge from "@/components/common/StatusBadge";
import DataTable from "@/components/common/DataTable";
import Code128Barcode from "@/components/common/Code128Barcode";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate, formatDateTime, formatInr, formatNumber } from "@/utils/format";

const TABS = ["Overview", "Inventory", "Barcodes", "Batch & Expiry", "Stock Movement"];

export default function ProductDetailsScreen({ selectedId, onNavigate }) {
  const [tab, setTab] = useState("Overview");
  const { data: listRes } = useAsyncData(() => masterService.listProducts({}), []);
  const products = listRes?.data || [];
  const targetId = selectedId || products[0]?._id;

  const { data, loading, error, reload } = useAsyncData(
    () => (targetId ? masterService.getProductDetails(targetId) : Promise.resolve(null)),
    [targetId],
    Boolean(targetId)
  );

  const product = data?.data?.product;
  const inventory = data?.data?.inventory || [];
  const transactions = data?.data?.transactions || [];

  if (!targetId) return <div className="p-6 text-body-md text-on-surface-variant">Select a product from Product & SKU Management.</div>;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={product ? product.name : "Product Details"}
        subtitle={product ? `${product.productCode} • SKU ${product.sku} • ${product.clientId?.name || ""}` : "Loading..."}
        actions={
          <button type="button" onClick={() => onNavigate("products")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary">
            <span className="material-symbols-outlined text-title-md">arrow_back</span>
            Back to Products
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="border-b border-outline-variant flex items-center gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 font-label text-label-md whitespace-nowrap border-b-2 ${
              tab === t ? "border-primary text-primary" : "border-transparent text-text-secondary hover:text-on-surface"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading && <div className="p-6 text-on-surface-variant">Loading SKU details...</div>}

      {product && tab === "Overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-primary">SKU Specifications</h2>
              <StatusBadge status={product.status} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-body-md">
              <div><dt className="text-body-sm text-text-secondary">Product Code</dt><dd className="font-mono">{product.productCode}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">SKU</dt><dd className="font-mono">{product.sku}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Category</dt><dd>{product.category}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Brand</dt><dd>{product.brand || "—"}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">HSN Code</dt><dd className="font-mono">{product.hsnCode || "—"}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Unit Value</dt><dd>{formatInr(product.unitPriceInr)}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">UOM / Pack</dt><dd>{product.uom} ({product.packSize})</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Condition</dt><dd>{product.storageCondition}</dd></div>
            </dl>
          </div>
          <div className="lg:col-span-7 bg-surface border border-outline-variant rounded-md p-5">
            <h2 className="font-headline text-title-lg text-primary mb-3">Warehouse Distribution</h2>
            <DataTable
              rows={inventory}
              columns={[
                { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.name || "—" },
                { key: "locationId", label: "Location / Bin", render: (r) => <span className="font-mono">{r.locationId?.locationCode}</span> },
                { key: "batchNumber", label: "Batch", render: (r) => <span className="font-mono">{r.batchNumber}</span> },
                { key: "onHandQty", label: "On-Hand", align: "right", render: (r) => formatNumber(r.onHandQty) },
                { key: "reservedQty", label: "Reserved", align: "right", render: (r) => formatNumber(r.reservedQty) },
                { key: "availableQty", label: "Available", align: "right", render: (r) => formatNumber(r.availableQty) },
                { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              ]}
            />
          </div>
        </div>
      )}

      {product && tab === "Inventory" && (
        <DataTable
          rows={inventory}
          columns={[
            { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.name },
            { key: "locationId", label: "Bin", render: (r) => <span className="font-mono">{r.locationId?.locationCode}</span> },
            { key: "onHandQty", label: "On-Hand", align: "right" },
            { key: "reservedQty", label: "Reserved", align: "right" },
            { key: "availableQty", label: "Available", align: "right" },
            { key: "damagedQty", label: "Damaged", align: "right" },
            { key: "quarantinedQty", label: "Quarantined", align: "right" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}

      {product && tab === "Barcodes" && (
        <div className="bg-surface border border-outline-variant rounded-md p-6 flex flex-wrap gap-6 items-center">
          <Code128Barcode value={product.barcodeValue || product.sku} format="50x25mm" title={product.name} subtitle={`SKU: ${product.sku}`} />
          <Code128Barcode value={product.barcodeValue || product.sku} format="100x50mm" title={product.name} subtitle={`HSN: ${product.hsnCode} • ${formatInr(product.unitPriceInr)}`} />
        </div>
      )}

      {product && tab === "Batch & Expiry" && (
        <DataTable
          rows={inventory}
          columns={[
            { key: "batchNumber", label: "Batch Number", render: (r) => <span className="font-mono text-primary">{r.batchNumber}</span> },
            { key: "mfgDate", label: "Mfg Date", render: (r) => formatDate(r.mfgDate) },
            { key: "expiryDate", label: "Expiry Date", render: (r) => formatDate(r.expiryDate) },
            { key: "onHandQty", label: "Qty On-Hand", align: "right", render: (r) => formatNumber(r.onHandQty) },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}

      {product && tab === "Stock Movement" && (
        <DataTable
          rows={transactions}
          columns={[
            { key: "transactionId", label: "Txn ID", render: (r) => <span className="font-mono text-primary">{r.transactionId}</span> },
            { key: "transactionType", label: "Type", render: (r) => <StatusBadge status={r.transactionType} /> },
            { key: "route", label: "From → To", render: (r) => <span className="font-mono text-mono-sm">{r.sourceLocationCode || "EXT"} → {r.destinationLocationCode || "OUT"}</span> },
            { key: "quantity", label: "Qty", align: "right" },
            { key: "referenceDocNumber", label: "Reference" },
            { key: "timestamp", label: "Timestamp", render: (r) => formatDateTime(r.timestamp) },
          ]}
        />
      )}
    </div>
  );
}
