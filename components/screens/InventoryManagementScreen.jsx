"use client";
import { useState } from "react";
import { inventoryService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import KpiCard from "@/components/common/KpiCard";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { downloadTextFile, formatDate, formatNumber } from "@/utils/format";

export default function InventoryManagementScreen({ clientId, warehouseId, onNavigate, pushToast, globalSearch }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const effectiveSearch = search || globalSearch || "";
  const { data, loading, error, reload } = useAsyncData(
    () => inventoryService.listInventory({ clientId, warehouseId, search: effectiveSearch, status: statusFilter }),
    [clientId, warehouseId, effectiveSearch, statusFilter]
  );

  const rows = data?.data || [];
  const totals = rows.reduce(
    (acc, r) => {
      acc.onHand += r.onHandQty || 0;
      acc.reserved += r.reservedQty || 0;
      acc.available += r.availableQty || 0;
      acc.damaged += r.damagedQty || 0;
      acc.quarantined += r.quarantinedQty || 0;
      return acc;
    },
    { onHand: 0, reserved: 0, available: 0, damaged: 0, quarantined: 0 }
  );

  const handleExport = async () => {
    try {
      const csv = await inventoryService.exportInventoryCsv({ clientId, warehouseId, search: effectiveSearch, status: statusFilter });
      downloadTextFile("we3-inventory-snapshot.csv", csv);
      pushToast?.("Exported inventory CSV");
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Inventory Overview"
        subtitle="Real-time bin balances distinguishing On-hand, Reserved, Available, Damaged, and Quarantined stock"
        actions={
          <>
            <button type="button" onClick={() => onNavigate("stock-transfer")} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary">
              <span className="material-symbols-outlined text-title-md">swap_horiz</span>
              Transfer / Adjust
            </button>
            <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
              <span className="material-symbols-outlined text-title-md">download</span>
              Export CSV
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiCard label="On-Hand Qty" value={formatNumber(totals.onHand)} icon="inventory_2" />
        <KpiCard label="Reserved Qty" value={formatNumber(totals.reserved)} icon="lock" tone="orange" />
        <KpiCard label="Available Qty" value={formatNumber(totals.available)} icon="check_circle" tone="success" />
        <KpiCard label="Damaged Qty" value={formatNumber(totals.damaged)} icon="broken_image" tone="error" />
        <KpiCard label="Quarantined Qty" value={formatNumber(totals.quarantined)} icon="science" tone="warning" />
      </div>

      <div className="bg-surface border border-outline-variant rounded-md p-3 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search SKU or batch number..."
          className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-outline-variant text-body-md focus:border-primary focus:outline-none"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-body-md">
          <option value="ALL">All Stock Statuses</option>
          <option value="Available">Available</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Reserved">Reserved</option>
          <option value="Near Expiry">Near Expiry</option>
          <option value="Damaged">Damaged</option>
          <option value="Quarantined">Quarantined</option>
        </select>
      </div>

      <DataTable
        loading={loading}
        rows={rows}
        columns={[
          { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "—" },
          { key: "warehouseId", label: "WH", render: (r) => r.warehouseId?.warehouseCode || "—" },
          { key: "locationId", label: "Location", render: (r) => <span className="font-mono text-mono-sm text-primary">{r.locationId?.locationCode || "—"}</span> },
          { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-mono-md font-semibold">{r.sku}</span> },
          { key: "productId", label: "Product Name", render: (r) => r.productId?.name || "—" },
          { key: "batchNumber", label: "Batch", render: (r) => <span className="font-mono text-mono-sm">{r.batchNumber}</span> },
          { key: "expiryDate", label: "Expiry", render: (r) => formatDate(r.expiryDate) },
          { key: "onHandQty", label: "On-hand", align: "right", render: (r) => formatNumber(r.onHandQty) },
          { key: "reservedQty", label: "Reserved", align: "right", render: (r) => formatNumber(r.reservedQty) },
          { key: "availableQty", label: "Available", align: "right", render: (r) => <span className="font-semibold text-success">{formatNumber(r.availableQty)}</span> },
          { key: "damagedQty", label: "Dmg / Qrn", align: "right", render: (r) => `${r.damagedQty || 0} / ${r.quarantinedQty || 0}` },
          { key: "status", label: "Stock Status", render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}
