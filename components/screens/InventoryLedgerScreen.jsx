"use client";
import { useState } from "react";
import { inventoryService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { downloadTextFile, formatDateTime } from "@/utils/format";

export default function InventoryLedgerScreen({ clientId, warehouseId, pushToast, globalSearch }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [selectedTxn, setSelectedTxn] = useState(null);

  const effectiveSearch = search || globalSearch || "";
  const { data, loading, error, reload } = useAsyncData(
    () => inventoryService.listTransactions({ clientId, warehouseId, search: effectiveSearch, transactionType: typeFilter }),
    [clientId, warehouseId, effectiveSearch, typeFilter]
  );

  const txns = data?.data || [];

  const handleExport = async () => {
    try {
      const csv = await inventoryService.exportTransactionsCsv({ clientId, warehouseId, search: effectiveSearch, transactionType: typeFilter });
      downloadTextFile("we3-inventory-ledger.csv", csv);
      pushToast?.("Exported ledger CSV");
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Inventory Transaction Ledger"
        subtitle="Immutable stock movement ledger across receiving, put-away, reservation, picking, transfers, and adjustments"
        actions={
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
            <span className="material-symbols-outlined text-title-md">download</span>
            Export Ledger CSV
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="bg-surface border border-outline-variant rounded-md p-3 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search TXN ID, SKU, or reference doc..."
          className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-outline-variant text-body-md focus:border-primary focus:outline-none"
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-body-md">
          <option value="ALL">All Transaction Types</option>
          {["RECEIPT", "PUTAWAY", "RESERVATION", "RELEASE_RESERVATION", "PICK", "DISPATCH", "TRANSFER", "ADJUSTMENT_IN", "ADJUSTMENT_OUT", "DAMAGE", "QUARANTINE", "QI_RELEASE", "RETURN_RESTOCK"].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <DataTable
        loading={loading}
        rows={txns}
        onRowClick={(r) => setSelectedTxn(r)}
        columns={[
          { key: "transactionId", label: "Transaction ID", render: (r) => <span className="font-mono text-primary font-semibold">{r.transactionId}</span> },
          { key: "timestamp", label: "Date & Time", render: (r) => <span className="text-body-sm">{formatDateTime(r.timestamp)}</span> },
          { key: "transactionType", label: "Type", render: (r) => <StatusBadge status={r.transactionType} /> },
          { key: "clientId", label: "Client", render: (r) => r.clientId?.clientCode || "—" },
          { key: "warehouseId", label: "WH", render: (r) => r.warehouseId?.warehouseCode || "—" },
          { key: "sku", label: "Product", render: (r) => <span className="font-mono">{r.sku}</span> },
          { key: "sourceLocationCode", label: "Source", render: (r) => <span className="font-mono text-mono-sm">{r.sourceLocationCode || "—"}</span> },
          { key: "destinationLocationCode", label: "Destination", render: (r) => <span className="font-mono text-mono-sm">{r.destinationLocationCode || "—"}</span> },
          { key: "batchNumber", label: "Batch", render: (r) => <span className="font-mono text-mono-sm">{r.batchNumber}</span> },
          { key: "qtyIn", label: "Qty In", align: "right", render: (r) => <span className="text-success font-medium">{r.qtyIn || 0}</span> },
          { key: "qtyOut", label: "Qty Out", align: "right", render: (r) => <span className="text-error font-medium">{r.qtyOut || 0}</span> },
          { key: "referenceDocNumber", label: "Reference Doc", render: (r) => <span className="font-mono text-mono-sm">{r.referenceDocNumber || "—"}</span> },
          { key: "performedByName", label: "Performed By" },
        ]}
      />

      <Drawer
        open={Boolean(selectedTxn)}
        title={selectedTxn?.transactionId || ""}
        subtitle="User Audit Details & Movement Provenance"
        onClose={() => setSelectedTxn(null)}
      >
        {selectedTxn && (
          <div className="flex flex-col gap-4 text-body-md">
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between">
              <div>
                <div className="font-label text-label-sm text-text-secondary">Transaction Type</div>
                <div className="font-headline text-title-lg text-primary mt-0.5">{selectedTxn.transactionType}</div>
              </div>
              <StatusBadge status={selectedTxn.status} />
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div><dt className="text-body-sm text-text-secondary">Client</dt><dd>{selectedTxn.clientId?.name}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Warehouse</dt><dd>{selectedTxn.warehouseId?.name}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">SKU</dt><dd className="font-mono">{selectedTxn.sku}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Batch</dt><dd className="font-mono">{selectedTxn.batchNumber}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Source Bin</dt><dd className="font-mono">{selectedTxn.sourceLocationCode || "External"}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Destination Bin</dt><dd className="font-mono">{selectedTxn.destinationLocationCode || "Outbound"}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Quantity</dt><dd className="font-semibold">{selectedTxn.quantity}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Reference Doc</dt><dd className="font-mono">{selectedTxn.referenceDocType} {selectedTxn.referenceDocNumber}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Performed By</dt><dd>{selectedTxn.performedByName}</dd></div>
              <div><dt className="text-body-sm text-text-secondary">Timestamp</dt><dd>{formatDateTime(selectedTxn.timestamp)}</dd></div>
            </dl>
            <div>
              <div className="text-body-sm text-text-secondary mb-1">Remarks</div>
              <div className="p-3 rounded border border-outline-variant bg-surface-container-low">{selectedTxn.remarks || "No remarks"}</div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
