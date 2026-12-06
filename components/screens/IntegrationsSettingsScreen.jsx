"use client";
import { useState, useEffect } from "react";
import { adminService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import StatusBadge from "@/components/common/StatusBadge";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";

export default function IntegrationsSettingsScreen({ pushToast }) {
  const { data, loading, error, reload } = useAsyncData(() => adminService.listSettings(), []);
  const settings = data?.data || [];

  const [org, setOrg] = useState({
    companyName: "WE3 Supply Chain Solutions Pvt Ltd",
    gstin: "27AABCW1122K1Z9",
    defaultCurrency: "INR",
    timezone: "Asia/Kolkata",
  });
  const [barcodeCfg, setBarcodeCfg] = useState({
    defaultSymbology: "CODE128",
    defaultFormat: "50x25mm",
    printerName: "Zebra ZD421 Thermal",
  });

  useEffect(() => {
    const orgDoc = settings.find((s) => s.key === "organisation");
    const barDoc = settings.find((s) => s.key === "barcode");
    if (orgDoc?.value) setOrg(orgDoc.value);
    if (barDoc?.value) setBarcodeCfg(barDoc.value);
  }, [settings]);

  const intDoc = settings.find((s) => s.key === "integrations")?.value || {};

  const handleSave = async () => {
    try {
      await Promise.all([
        adminService.updateSetting("organisation", { section: "Organisation Settings", value: org }),
        adminService.updateSetting("barcode", { section: "Barcode Settings", value: barcodeCfg }),
      ]);
      pushToast?.("Saved system configuration to MongoDB");
      reload();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Integrations & System Settings"
        subtitle="Manage organisation compliance, thermal printer defaults, ERP/courier connectors, and webhooks"
        actions={
          <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90">
            <span className="material-symbols-outlined text-title-md">save</span>
            Save Configuration
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reload} />

      {loading && <div className="p-6 text-on-surface-variant">Loading configuration...</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-4">
          <h2 className="font-headline text-title-lg text-primary">Organisation & Regional Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-label text-label-sm mb-1">Company Legal Name</label>
              <input value={org.companyName || ""} onChange={(e) => setOrg({ ...org, companyName: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Corporate GSTIN</label>
              <input value={org.gstin || ""} onChange={(e) => setOrg({ ...org, gstin: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Default Currency</label>
              <input value={org.defaultCurrency || "INR"} onChange={(e) => setOrg({ ...org, defaultCurrency: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
            </div>
          </div>

          <h2 className="font-headline text-title-lg text-primary pt-3 border-t border-outline-variant">Barcode & Printer Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-label text-label-sm mb-1">Default Label Template</label>
              <select value={barcodeCfg.defaultFormat || "50x25mm"} onChange={(e) => setBarcodeCfg({ ...barcodeCfg, defaultFormat: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface font-mono">
                <option value="50x25mm">50x25mm</option>
                <option value="50x30mm">50x30mm</option>
                <option value="100x50mm">100x50mm</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-sm mb-1">Thermal Printer</label>
              <input value={barcodeCfg.printerName || ""} onChange={(e) => setBarcodeCfg({ ...barcodeCfg, printerName: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 bg-surface border border-outline-variant rounded-md p-5 flex flex-col gap-4">
          <h2 className="font-headline text-title-lg text-primary">Connected Systems & Sync Status</h2>
          <div className="space-y-3">
            {Object.entries(intDoc).map(([k, v]) => (
              <div key={k} className="p-3 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between">
                <div>
                  <div className="font-label text-label-md">{v.name}</div>
                  <div className="text-body-sm text-text-secondary">Last Sync: {v.lastSync}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status="Active" />
                  <button type="button" onClick={() => pushToast?.(`Triggered sync check for ${v.name}`)} className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary">
                    Retry Sync
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
