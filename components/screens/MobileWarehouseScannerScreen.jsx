"use client";
import { useState } from "react";
import { operationsService } from "@/services/wmsService";
import Code128Barcode from "@/components/common/Code128Barcode";
import { PageHeader } from "@/components/common/StateViews";

const MODES = ["Put-away", "Receive", "Pick", "Pack", "Dispatch", "Audit"];

export default function MobileWarehouseScannerScreen({ onNavigate, pushToast }) {
  const [mode, setMode] = useState("Pick");
  const [scanInput, setScanInput] = useState("CL001-PRD000001");
  const [lookupResult, setLookupResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e) => {
    e?.preventDefault();
    if (!scanInput.trim()) return;
    setLoading(true);
    try {
      const res = await operationsService.lookupBarcode(scanInput.trim());
      setLookupResult(res.data);
      if (res.data) {
        pushToast?.(`Scanned ${res.data.barcodeType}: ${res.data.barcodeValue}`);
      } else {
        pushToast?.(`No registered label for "${scanInput}", ready for manual capture`, "warning");
      }
    } catch (err) {
      pushToast?.(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const routeMap = {
    "Put-away": "putaway",
    Receive: "goods-receiving",
    Pick: "picking",
    Pack: "packing",
    Dispatch: "dispatch",
    Audit: "stock-audit",
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Mobile Warehouse Scanner"
        subtitle="Focused handheld scanning interface (390px RF terminal view) with live barcode lookup"
      />

      <div className="max-w-[420px] w-full mx-auto bg-surface border border-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="bg-primary text-on-primary px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined">qr_code_scanner</span>
            <span className="font-label text-label-lg">WE3 RF Scanner</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-success text-on-success font-label text-label-sm">Online</span>
        </div>

        <div className="p-4 flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-1.5">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`min-h-[44px] px-2 rounded border font-label text-label-sm ${
                  mode === m ? "bg-primary text-on-primary border-primary" : "bg-surface-container-low border-outline-variant text-on-surface"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <form onSubmit={handleLookup} className="flex flex-col gap-2">
            <label className="font-label text-label-sm text-text-secondary">Scan or Enter Code 128 Value</label>
            <div className="flex gap-2">
              <input
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="Scan SKU / Bin / HU / Carton..."
                className="flex-1 min-h-[48px] px-3 rounded border border-outline-variant font-mono text-body-md focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-md"
              >
                {loading ? "..." : "Scan"}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {["CL001-PRD000001", "WH01-Z01-R01-B01", "HU000000123", "CTN-2026-77101"].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setScanInput(sample)}
                  className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-mono text-primary hover:bg-primary-soft"
                >
                  {sample}
                </button>
              ))}
            </div>
          </form>

          {lookupResult && (
            <div className="p-3 rounded border border-outline-variant bg-surface-container-low flex flex-col items-center gap-2">
              <Code128Barcode
                value={lookupResult.barcodeValue}
                format={lookupResult.labelFormat || "50x25mm"}
                title={lookupResult.labelTitle}
                subtitle={lookupResult.labelSubtitle}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate(routeMap[mode])}
            className="w-full min-h-[48px] rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
          >
            Confirm Scan & Execute {mode}
          </button>
        </div>
      </div>
    </div>
  );
}
