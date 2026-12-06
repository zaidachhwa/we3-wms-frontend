"use client";
import { useState } from "react";
import { getScreenMeta } from "./screenRegistry";

export default function TopHeader({
  activeScreen,
  onNavigate,
  onOpenMobileMenu,
  user,
  onLogout,
  clients = [],
  warehouses = [],
  selectedClientId,
  onSelectClient,
  selectedWarehouseId,
  onSelectWarehouse,
  globalSearch,
  onGlobalSearchChange,
  alertCount = 0,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const meta = getScreenMeta(activeScreen);

  const initials = (user?.name || "WE")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-16 bg-surface border-b border-outline-variant px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Toggle navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-title-lg">menu</span>
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm whitespace-nowrap overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="font-body text-body-sm text-text-secondary hover:text-primary hidden sm:inline"
          >
            WE3 WMS
          </button>
          <span className="text-text-secondary hidden sm:inline">/</span>
          {meta.parent && (
            <>
              <button
                type="button"
                onClick={() => onNavigate(meta.parent)}
                className="font-body text-body-sm text-text-secondary hover:text-primary"
              >
                {getScreenMeta(meta.parent).label}
              </button>
              <span className="text-text-secondary">/</span>
            </>
          )}
          <span className="font-label text-label-md text-primary truncate">{meta.label}</span>
        </nav>
      </div>

      <div className="flex items-center gap-2 min-w-0">
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-outline-variant bg-surface-container-low w-48 xl:w-56">
          <span className="material-symbols-outlined text-title-md text-on-surface-variant">search</span>
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder="Search SKU, ASN, Order..."
            className="w-full bg-transparent border-0 p-0 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
        </div>

        {/* Client Selector */}
        <select
          aria-label="Global Client Selector"
          value={selectedClientId}
          onChange={(e) => onSelectClient(e.target.value)}
          disabled={user?.clients?.length > 0 && user.clients.length === 1}
          className="hidden sm:block py-1.5 pl-2.5 pr-7 rounded border border-outline-variant bg-surface text-body-sm text-on-surface font-medium focus:border-primary focus:outline-none max-w-[160px]"
        >
          {(!user?.clients || user.clients.length !== 1) && <option value="ALL">All Clients</option>}
          {clients.map((c) => (
            <option key={c._id} value={c._id}>
              {c.clientCode} • {c.name}
            </option>
          ))}
        </select>

        {/* Warehouse Selector */}
        <select
          aria-label="Global Warehouse Selector"
          value={selectedWarehouseId}
          onChange={(e) => onSelectWarehouse(e.target.value)}
          disabled={user?.warehouses?.length > 0 && user.warehouses.length === 1}
          className="hidden sm:block py-1.5 pl-2.5 pr-7 rounded border border-outline-variant bg-surface text-body-sm text-on-surface font-medium focus:border-primary focus:outline-none max-w-[160px]"
        >
          {(!user?.warehouses || user.warehouses.length !== 1) && <option value="ALL">All Warehouses</option>}
          {warehouses.map((w) => (
            <option key={w._id} value={w._id}>
              {w.warehouseCode} • {w.city}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => onNavigate("mobile-scanner")}
          title="Open Barcode Scanner"
          className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low font-label text-label-sm whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md text-primary">qr_code_scanner</span>
          <span>Scan</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("goods-receiving")}
          title="Quick Goods Receiving"
          className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low font-label text-label-sm whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-title-md text-primary">move_to_inbox</span>
          <span>GRN</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("inventory")}
          aria-label={`${alertCount} stock alerts`}
          className="relative inline-flex items-center justify-center w-9 h-9 shrink-0 rounded border border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-title-lg">notifications</span>
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-secondary text-on-secondary font-label text-label-sm tabular-nums">
              {alertCount}
            </span>
          )}
        </button>

        <div className="relative pl-2 border-l border-outline-variant shrink-0">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            className="flex items-center gap-2 text-left hover:opacity-90"
          >
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md">
              {initials}
            </div>
            <div className="hidden xl:flex flex-col">
              <span className="font-label text-label-md text-on-surface leading-tight truncate max-w-[120px]">{user?.name}</span>
              <span className="font-body text-body-sm text-on-surface-variant leading-tight">{user?.role}</span>
            </div>
            <span className="material-symbols-outlined text-title-md text-on-surface-variant">expand_more</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-surface border border-outline-variant rounded-md shadow-xl p-2 z-50">
              <div className="px-3 py-2 border-b border-outline-variant mb-1">
                <div className="font-label text-label-md text-on-surface">{user?.name}</div>
                <div className="font-body text-body-sm text-text-secondary truncate">{user?.email}</div>
                <div className="mt-1 inline-block px-2 py-0.5 rounded bg-primary-soft text-primary font-label text-label-sm">
                  {user?.role}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate("mobile-operator");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded text-body-md text-on-surface hover:bg-surface-container-low text-left"
              >
                <span className="material-symbols-outlined text-title-md text-primary">smartphone</span>
                <span>Mobile Operator View</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded text-body-md text-error hover:bg-error-container/40 text-left"
              >
                <span className="material-symbols-outlined text-title-md">logout</span>
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
