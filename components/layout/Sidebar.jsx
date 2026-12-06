"use client";
import { NAV_GROUPS, SCREENS } from "./screenRegistry";

export default function Sidebar({ activeScreen, onNavigate, user, mobileOpen, onCloseMobile }) {
  const allowedModules = user?.allowedModules || [];

  const visibleScreens = SCREENS.filter(
    (s) => s.inSidebar && (allowedModules.length === 0 || allowedModules.includes(s.moduleKey))
  );

  const navContent = (
    <div className="flex flex-col h-full justify-between bg-surface">
      <div className="flex flex-col min-h-0 flex-1">
        <div className="h-16 px-4 flex items-center justify-between border-b border-outline-variant bg-surface shrink-0">
          <button
            type="button"
            onClick={() => {
              onNavigate("dashboard");
              onCloseMobile?.();
            }}
            className="flex items-center gap-2 text-left"
          >
            <img src="/images/we3-logo.png" alt="WE3 Supply Chain Solutions" className="h-9 w-auto object-contain" />
          </button>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant"
            >
              <span className="material-symbols-outlined text-title-lg">close</span>
            </button>
          )}
        </div>

        <nav className="p-3 flex flex-col gap-3 overflow-y-auto flex-1">
          {NAV_GROUPS.map((group) => {
            const items = visibleScreens.filter((s) => s.group === group.id);
            if (items.length === 0) return null;

            if (group.id === "overview") {
              return (
                <div key={group.id} className="flex flex-col gap-1">
                  {items.map((item) => {
                    const isActive = activeScreen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          onCloseMobile?.();
                        }}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded font-label text-body-md text-left transition-colors ${
                          isActive
                            ? "bg-primary text-on-primary shadow-sm"
                            : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              );
            }

            return (
              <details key={group.id} open={group.defaultOpen} className="group">
                <summary className="flex items-center justify-between px-3 py-1 cursor-pointer list-none font-label text-label-sm text-text-secondary uppercase tracking-wider hover:text-primary select-none">
                  <span>{group.label}</span>
                  <span className="material-symbols-outlined text-title-lg transition-transform group-open:rotate-180" aria-hidden="true">
                    expand_more
                  </span>
                </summary>
                <div className="mt-1 flex flex-col gap-0.5">
                  {items.map((item) => {
                    const isActive = activeScreen === item.id || getParentMatch(activeScreen, item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          onCloseMobile?.();
                        }}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded font-body text-body-md text-left transition-colors ${
                          isActive
                            ? "bg-primary text-on-primary font-semibold"
                            : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-outline-variant bg-surface shrink-0">
        <div className="p-2.5 rounded bg-surface-container-low flex items-center justify-between gap-2">
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-primary truncate">{user?.role || "Operator"} Scope</span>
            <span className="font-body text-body-sm text-on-surface-variant truncate">
              {user?.warehouses?.length ? user.warehouses.map((w) => w.warehouseCode).join(", ") : "All Warehouses"}
            </span>
          </div>
          <span className="material-symbols-outlined text-title-lg text-primary shrink-0" aria-hidden="true">
            verified_user
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-64 shrink-0 bg-surface border-r border-outline-variant min-h-screen flex-col no-print">
        {navContent}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full bg-surface border-r border-outline-variant shadow-2xl">{navContent}</div>
          <div className="flex-1 bg-black/40" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}

function getParentMatch(activeScreen, itemId) {
  if (activeScreen === "client-profile" && itemId === "clients") return true;
  if (activeScreen === "product-details" && itemId === "products") return true;
  if (activeScreen === "order-details" && itemId === "orders") return true;
  return false;
}
