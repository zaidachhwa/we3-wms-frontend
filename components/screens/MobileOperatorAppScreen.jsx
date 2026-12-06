"use client";
import { useState } from "react";
import { adminService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import { PageHeader } from "@/components/common/StateViews";

export default function MobileOperatorAppScreen({ user, clientId, warehouseId, onNavigate, pushToast }) {
  const [torchOn, setTorchOn] = useState(false);
  const { data, reload } = useAsyncData(() => adminService.getDashboard({ clientId, warehouseId }), [clientId, warehouseId]);
  const queues = data?.data?.queues || {};

  const tiles = [
    { label: "Receive Goods", count: queues.openAsns || 0, icon: "move_to_inbox", screen: "goods-receiving" },
    { label: "Put-away", count: queues.pendingPutaways || 0, icon: "shelves", screen: "putaway" },
    { label: "Pick Orders", count: queues.pendingPicks || 0, icon: "trolley", screen: "picking" },
    { label: "Pack Orders", count: queues.pendingPacks || 0, icon: "package_2", screen: "packing" },
    { label: "Dispatch", count: queues.readyToDispatch || 0, icon: "local_shipping", screen: "dispatch" },
    { label: "Stock Audit", count: 1, icon: "fact_check", screen: "stock-audit" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="WE3 Mobile Warehouse Operator App"
        subtitle="Floor execution launchpad optimised for handheld devices and rapid task switching"
      />

      <div className="max-w-[420px] w-full mx-auto bg-surface border border-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="bg-primary text-on-primary p-4 flex items-center justify-between">
          <div>
            <div className="font-headline text-title-lg">{user?.name || "Operator"}</div>
            <div className="font-body text-body-sm text-white/80">{user?.role} • Floor Mode</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                reload();
                pushToast?.("Synced floor tasks safely (no duplicate posts)");
              }}
              className="px-2.5 py-1.5 rounded bg-white/15 font-label text-label-sm hover:bg-white/25"
            >
              Safe Retry Sync
            </button>
          </div>
        </div>

        <div className="p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-primary">Floor Operations</h2>
            <button
              type="button"
              onClick={() => setTorchOn((t) => !t)}
              className={`px-3 py-1 rounded border font-label text-label-sm ${torchOn ? "bg-secondary text-on-secondary border-secondary" : "border-outline-variant"}`}
            >
              {torchOn ? "Torch On" : "Torch Off"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {tiles.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => onNavigate(t.screen)}
                className="min-h-[84px] p-3 rounded-md border border-outline-variant bg-surface-container-low hover:border-primary flex flex-col justify-between text-left"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="material-symbols-outlined text-headline-md text-primary">{t.icon}</span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
                    {t.count}
                  </span>
                </div>
                <span className="font-label text-label-md text-on-surface">{t.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate("mobile-scanner")}
            className="w-full min-h-[52px] rounded bg-secondary text-on-secondary font-label text-label-lg flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined">qr_code_scanner</span>
            Open Barcode Lookup & Scanner
          </button>
        </div>
      </div>
    </div>
  );
}
