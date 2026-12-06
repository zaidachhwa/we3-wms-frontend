"use client";
import { useState } from "react";
import { masterService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import StatusBadge from "@/components/common/StatusBadge";
import DataTable from "@/components/common/DataTable";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate, formatInr, formatNumber } from "@/utils/format";

const TABS = ["Overview", "Products", "Inventory", "Orders", "Warehouses", "Service Rates", "Invoices"];

export default function ClientProfileScreen({ selectedId, onNavigate, onOpenProductDetails, onOpenOrderDetails }) {
  const [tab, setTab] = useState("Overview");

  const { data: listRes } = useAsyncData(() => masterService.listClients({}), []);
  const clients = listRes?.data || [];
  const targetId = selectedId || clients[0]?._id;

  const { data, loading, error, reload } = useAsyncData(
    () => (targetId ? masterService.getClientProfile(targetId) : Promise.resolve(null)),
    [targetId],
    Boolean(targetId)
  );

  const profile = data?.data;
  const client = profile?.client;

  if (!targetId) {
    return <div className="p-6 text-body-md text-on-surface-variant">Select a client from Client Management.</div>;
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={client ? client.name : "Client Profile"}
        subtitle={client ? `${client.clientCode} • GSTIN ${client.gstin} • ${client.address?.city || ""}, ${client.address?.state || ""}` : "Loading profile..."}
        actions={
          <button
            type="button"
            onClick={() => onNavigate("clients")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md hover:border-primary"
          >
            <span className="material-symbols-outlined text-title-md">arrow_back</span>
            Back to Clients
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      {/* Horizontal Tabs */}
      <div className="border-b border-outline-variant flex items-center gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 font-label text-label-md whitespace-nowrap border-b-2 transition-colors ${
              tab === t ? "border-primary text-primary" : "border-transparent text-text-secondary hover:text-on-surface"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading && <div className="p-6 text-on-surface-variant">Loading client profile...</div>}

      {client && tab === "Overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-primary">Organisation & Compliance</h2>
              <StatusBadge status={client.status} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-body-md">
              <div><dt className="text-text-secondary text-body-sm">Client ID</dt><dd className="font-mono">{client.clientCode}</dd></div>
              <div><dt className="text-text-secondary text-body-sm">GSTIN</dt><dd className="font-mono">{client.gstin}</dd></div>
              <div><dt className="text-text-secondary text-body-sm">Contact</dt><dd>{client.contactPerson}</dd></div>
              <div><dt className="text-text-secondary text-body-sm">Phone</dt><dd>{client.phone}</dd></div>
              <div><dt className="text-text-secondary text-body-sm">Billing Cycle</dt><dd>{client.billingCycle}</dd></div>
              <div><dt className="text-text-secondary text-body-sm">Credit Days</dt><dd>{client.creditDays} days</dd></div>
            </dl>
          </section>

          <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-md p-5">
            <h2 className="font-headline text-title-lg text-primary mb-3">Stock Distribution by Warehouse</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              {(client.assignedWarehouses || []).map((w) => {
                const qty = (profile.inventory || [])
                  .filter((i) => String(i.warehouseId?._id) === String(w._id))
                  .reduce((s, i) => s + (i.onHandQty || 0), 0);
                return (
                  <div key={w._id} className="p-3 rounded border border-outline-variant bg-surface-container-low">
                    <div className="font-label text-label-md text-primary">{w.warehouseCode} — {w.name}</div>
                    <div className="font-headline text-headline-md mt-1 tabular-nums">{formatNumber(qty)} units</div>
                  </div>
                );
              })}
            </div>
            <h3 className="font-label text-label-md text-primary mb-2">Recent Orders</h3>
            <div className="divide-y divide-outline-variant">
              {(profile.orders || []).slice(0, 5).map((o) => (
                <button
                  key={o._id}
                  type="button"
                  onClick={() => onOpenOrderDetails?.(o._id)}
                  className="w-full py-2 flex items-center justify-between text-left hover:bg-surface-container-low px-2 rounded"
                >
                  <span className="font-mono text-mono-md text-primary">{o.orderNumber}</span>
                  <span className="text-body-sm text-on-surface-variant">{o.customerName}</span>
                  <StatusBadge status={o.status} />
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {client && tab === "Products" && (
        <DataTable
          columns={[
            { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-primary">{r.sku}</span> },
            { key: "name", label: "Product Name" },
            { key: "category", label: "Category" },
            { key: "hsnCode", label: "HSN" },
            { key: "unitPriceInr", label: "Price", align: "right", render: (r) => formatInr(r.unitPriceInr) },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={profile.products || []}
          onRowClick={(r) => onOpenProductDetails?.(r._id)}
        />
      )}

      {client && tab === "Inventory" && (
        <DataTable
          columns={[
            { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-primary">{r.sku}</span> },
            { key: "warehouseId", label: "Warehouse", render: (r) => r.warehouseId?.warehouseCode },
            { key: "locationId", label: "Location", render: (r) => <span className="font-mono">{r.locationId?.locationCode}</span> },
            { key: "batchNumber", label: "Batch" },
            { key: "onHandQty", label: "On-Hand", align: "right", render: (r) => formatNumber(r.onHandQty) },
            { key: "reservedQty", label: "Reserved", align: "right", render: (r) => formatNumber(r.reservedQty) },
            { key: "availableQty", label: "Available", align: "right", render: (r) => formatNumber(r.availableQty) },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={profile.inventory || []}
        />
      )}

      {client && tab === "Orders" && (
        <DataTable
          columns={[
            { key: "orderNumber", label: "Order #", render: (r) => <span className="font-mono text-primary">{r.orderNumber}</span> },
            { key: "customerName", label: "Customer" },
            { key: "channel", label: "Channel" },
            { key: "totalOrderedQty", label: "Ordered", align: "right" },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={profile.orders || []}
          onRowClick={(r) => onOpenOrderDetails?.(r._id)}
        />
      )}

      {client && tab === "Warehouses" && (
        <DataTable
          columns={[
            { key: "warehouseCode", label: "Code", render: (r) => <span className="font-mono text-primary">{r.warehouseCode}</span> },
            { key: "name", label: "Warehouse Name" },
            { key: "city", label: "City" },
            { key: "state", label: "State" },
          ]}
          rows={client.assignedWarehouses || []}
        />
      )}

      {client && tab === "Service Rates" && (
        <div className="bg-surface border border-outline-variant rounded-md p-5">
          <h2 className="font-headline text-title-lg text-primary mb-3">Contractual Rate Card</h2>
          {profile.rateCard ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div><div className="text-body-sm text-text-secondary">Storage / Pallet / Day</div><div className="font-headline text-title-lg">{formatInr(profile.rateCard.storagePerPalletPerDayInr)}</div></div>
              <div><div className="text-body-sm text-text-secondary">Inbound / Unit</div><div className="font-headline text-title-lg">{formatInr(profile.rateCard.inboundPerUnitInr)}</div></div>
              <div><div className="text-body-sm text-text-secondary">Outbound Pick & Pack</div><div className="font-headline text-title-lg">{formatInr(profile.rateCard.outboundPickPackPerOrderInr)}</div></div>
              <div><div className="text-body-sm text-text-secondary">GST Rate</div><div className="font-headline text-title-lg">{profile.rateCard.gstRatePercent}%</div></div>
            </div>
          ) : (
            <p className="text-body-md text-on-surface-variant">Standard tariff active.</p>
          )}
        </div>
      )}

      {client && tab === "Invoices" && (
        <DataTable
          columns={[
            { key: "invoiceNumber", label: "Invoice #", render: (r) => <span className="font-mono text-primary">{r.invoiceNumber}</span> },
            { key: "billingPeriod", label: "Period" },
            { key: "totalAmountInr", label: "Total (INR)", align: "right", render: (r) => formatInr(r.totalAmountInr) },
            { key: "dueDate", label: "Due Date", render: (r) => formatDate(r.dueDate) },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={profile.invoices || []}
        />
      )}
    </div>
  );
}
