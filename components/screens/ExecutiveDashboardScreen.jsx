"use client";
import { useState } from "react";
import { adminService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import KpiCard from "@/components/common/KpiCard";
import StatusBadge from "@/components/common/StatusBadge";
import { ErrorBanner } from "@/components/common/StateViews";
import { formatInr, formatNumber, formatDateTime } from "@/utils/format";

export default function ExecutiveDashboardScreen({ user, clientId, warehouseId, onNavigate }) {
  const [dateRange, setDateRange] = useState("Today (06 Dec 2026)");

  const { data, loading, error, reload } = useAsyncData(
    () => adminService.getDashboard({ clientId, warehouseId }),
    [clientId, warehouseId]
  );

  const d = data?.data || {};
  const kpis = d.kpis || {};
  const queues = d.queues || {};

  return (
    <div className="flex flex-col gap-5">
      {/* Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-headline text-headline-lg text-primary">Welcome back, {user?.name || "Operator"}</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {dateRange} • Live 3PL warehouse operations across {kpis.totalWarehouses || 2} fulfilment hubs
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Date Range Filter"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="py-1.5 pl-3 pr-8 rounded border border-outline-variant bg-surface text-body-sm text-on-surface font-medium focus:border-primary focus:outline-none"
          >
            <option>Today (06 Dec 2026)</option>
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
            <option>This Quarter (Q3 FY26)</option>
          </select>
          <button
            type="button"
            onClick={() => onNavigate("inbound")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-lg">add</span>
            <span>Create ASN</span>
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={reload} />

      {/* Quick Actions Panel */}
      <section className="bg-surface border border-outline-variant rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <span className="font-label text-label-md text-primary">Quick Actions</span>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: "Create Client", icon: "corporate_fare", screen: "clients" },
            { label: "Add Product", icon: "category", screen: "products" },
            { label: "Create ASN", icon: "move_to_inbox", screen: "inbound" },
            { label: "Create Order", icon: "shopping_cart", screen: "orders" },
            { label: "Generate Barcode", icon: "barcode_scanner", screen: "barcodes" },
            { label: "Stock Transfer", icon: "swap_horiz", screen: "stock-transfer" },
          ].map((qa) => (
            <button
              key={qa.label}
              type="button"
              onClick={() => onNavigate(qa.screen)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-label-md hover:border-primary"
            >
              <span className="material-symbols-outlined text-title-lg text-primary">{qa.icon}</span>
              <span>{qa.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Active Clients"
          value={loading ? "—" : formatNumber(kpis.totalClients)}
          subtitle={`${formatNumber(kpis.totalProducts)} active SKUs`}
          icon="corporate_fare"
          onClick={() => onNavigate("clients")}
        />
        <KpiCard
          label="On-Hand Stock"
          value={loading ? "—" : formatNumber(kpis.totalOnHand)}
          subtitle={`${formatNumber(kpis.totalReserved)} reserved`}
          icon="inventory_2"
          onClick={() => onNavigate("inventory")}
        />
        <KpiCard
          label="Available Stock"
          value={loading ? "—" : formatNumber(kpis.totalAvailable)}
          subtitle={`${formatNumber(kpis.totalQuarantined)} QC hold`}
          icon="check_circle"
          tone="success"
          onClick={() => onNavigate("inventory")}
        />
        <KpiCard
          label="Total Orders"
          value={loading ? "—" : formatNumber(kpis.totalOrders)}
          subtitle={`${formatNumber(kpis.dispatchedToday)} shipments`}
          icon="shopping_cart"
          tone="orange"
          onClick={() => onNavigate("orders")}
        />
        <KpiCard
          label="Fulfilment SLA"
          value={loading ? "—" : `${kpis.slaPercent || 0}%`}
          subtitle="Target 98.5%"
          icon="verified"
          tone="success"
          onClick={() => onNavigate("reports")}
        />
        <KpiCard
          label="Stock Value"
          value={loading ? "—" : formatInr(kpis.totalValueInr)}
          subtitle={`${formatNumber(kpis.openReturns)} open returns`}
          icon="currency_rupee"
          onClick={() => onNavigate("billing")}
        />
      </section>

      {/* Charts & Capacity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Inbound vs Outbound Trend */}
        <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-md p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-headline text-title-lg text-primary">Inbound vs Outbound Trend</h2>
              <p className="font-body text-body-sm text-on-surface-variant">Weekly unit throughput across active hubs</p>
            </div>
            <div className="flex items-center gap-4 font-label text-label-sm">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Inbound
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-secondary" /> Outbound
              </span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {(d.inboundOutboundTrend || []).map((pt) => {
              const maxVal = 2400;
              const inH = Math.min(100, Math.round((pt.inbound / maxVal) * 100));
              const outH = Math.min(100, Math.round((pt.outbound / maxVal) * 100));
              return (
                <div key={pt.label} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1 h-32">
                    <div
                      title={`Inbound: ${pt.inbound}`}
                      style={{ height: `${inH}%` }}
                      className="w-3.5 bg-primary rounded-t"
                    />
                    <div
                      title={`Outbound: ${pt.outbound}`}
                      style={{ height: `${outH}%` }}
                      className="w-3.5 bg-secondary rounded-t"
                    />
                  </div>
                  <span className="font-label text-label-sm text-text-secondary">{pt.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Warehouse Capacity Utilisation */}
        <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline text-title-lg text-primary">Warehouse Capacity Utilisation</h2>
            <p className="font-body text-body-sm text-on-surface-variant">Pallet positions occupied vs total capacity</p>
          </div>
          <div className="flex flex-col gap-4">
            {(d.warehouseCapacity || []).map((wh) => (
              <div key={wh.code} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-on-surface">
                    {wh.code} — {wh.name} ({wh.city})
                  </span>
                  <span className="font-mono text-mono-md text-primary tabular-nums">{wh.utilisationPercent}%</span>
                </div>
                <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${wh.utilisationPercent > 85 ? "bg-secondary" : "bg-primary"}`}
                    style={{ width: `${wh.utilisationPercent}%` }}
                  />
                </div>
                <div className="flex justify-between font-body text-body-sm text-text-secondary tabular-nums">
                  <span>Used: {formatNumber(wh.usedPallets)} pallets</span>
                  <span>Cap: {formatNumber(wh.totalPallets)} pallets</span>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-outline-variant">
            <div className="font-label text-label-sm text-text-secondary uppercase mb-2">Inventory by Warehouse</div>
            <div className="flex flex-wrap gap-3">
              {(d.inventoryByWarehouse || []).map((iw) => (
                <div key={iw.name} className="px-3 py-2 rounded bg-surface-container-low border border-outline-variant flex-1 min-w-[140px]">
                  <div className="font-body text-body-sm text-on-surface-variant truncate">{iw.name}</div>
                  <div className="font-headline text-title-lg text-primary tabular-nums">{formatNumber(iw.units)} units</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Pending Operational Queues */}
      <section className="bg-surface border border-outline-variant rounded-md p-5">
        <h2 className="font-headline text-title-lg text-primary mb-3">Pending Operational Queues</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            { label: "Open ASNs", val: queues.openAsns || 0, screen: "inbound" },
            { label: "Pending QC", val: queues.pendingQc || 0, screen: "quality-inspection" },
            { label: "Put-away Tasks", val: queues.pendingPutaways || 0, screen: "putaway" },
            { label: "To Allocate", val: queues.pendingAllocation || 0, screen: "orders" },
            { label: "Pick Tasks", val: queues.pendingPicks || 0, screen: "picking" },
            { label: "Pack Queue", val: queues.pendingPacks || 0, screen: "packing" },
            { label: "Ready Dispatch", val: queues.readyToDispatch || 0, screen: "dispatch" },
            { label: "Open Returns", val: queues.openReturns || 0, screen: "returns" },
          ].map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => onNavigate(q.screen)}
              className="p-3 rounded border border-outline-variant bg-surface-container-low hover:border-primary text-left transition-colors"
            >
              <div className="font-headline text-headline-md text-primary tabular-nums">{q.val}</div>
              <div className="font-label text-label-sm text-on-surface-variant mt-0.5">{q.label}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Critical Stock Alerts & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-surface border border-outline-variant rounded-md overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-primary">Critical Stock Alerts</h2>
            <button
              type="button"
              onClick={() => onNavigate("inventory")}
              className="font-label text-label-md text-primary hover:underline"
            >
              View All Inventory
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase">SKU</th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase">Product</th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase">Hub</th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase text-right">Available</th>
                  <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary uppercase">Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {(d.criticalAlerts || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-body-md text-on-surface-variant">
                      No critical stock alerts.
                    </td>
                  </tr>
                ) : (
                  (d.criticalAlerts || []).map((a, idx) => (
                    <tr key={`${a.sku}-${idx}`} className="hover:bg-surface-container-low">
                      <td className="px-4 py-2.5 font-mono text-mono-md text-primary">{a.sku}</td>
                      <td className="px-4 py-2.5 font-body text-body-md text-on-surface">{a.productName}</td>
                      <td className="px-4 py-2.5 font-mono text-mono-sm">{a.warehouseCode}</td>
                      <td className="px-4 py-2.5 font-body text-body-md text-right tabular-nums">{formatNumber(a.availableQty)}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={a.alertType.includes("Damaged") ? "Damaged" : "Near Expiry"} />
                        <span className="ml-1.5 font-body text-body-sm text-on-surface-variant">{a.alertType}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-surface border border-outline-variant rounded-md overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-primary">Recent Activities</h2>
            <button
              type="button"
              onClick={() => onNavigate("security-logs")}
              className="font-label text-label-md text-primary hover:underline"
            >
              Audit Logs
            </button>
          </div>
          <div className="divide-y divide-outline-variant">
            {(d.recentActivities || []).map((act) => (
              <div key={act._id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-body text-body-md text-on-surface truncate">{act.action}</div>
                  <div className="font-body text-body-sm text-text-secondary">
                    {act.userName} • {act.module}
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-text-secondary shrink-0">
                  {formatDateTime(act.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
