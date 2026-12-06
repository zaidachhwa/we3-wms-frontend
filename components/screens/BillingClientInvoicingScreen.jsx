"use client";
import { useState } from "react";
import { adminService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Modal, Drawer } from "@/components/common/Modal";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDate, formatInr } from "@/utils/format";

const TABS = ["Client Billing & Invoices", "Client Rate Cards", "Billing Configuration", "Outstanding & Credit Notes"];

export default function BillingClientInvoicingScreen({ clientId, clients = [], pushToast }) {
  const [tab, setTab] = useState("Client Billing & Invoices");
  const [genOpen, setGenOpen] = useState(false);
  const [payInv, setPayInv] = useState(null);
  const [viewInv, setViewInv] = useState(null);
  const [genForm, setGenForm] = useState({ clientId: "", billingPeriod: "Dec 2026" });
  const [payForm, setPayForm] = useState({ amountInr: 0, paymentReference: "UTR-HDFC2026" });

  const { data: invRes, loading, error, reload: reloadInvs } = useAsyncData(
    () => adminService.listInvoices({ clientId }),
    [clientId]
  );
  const { data: rateRes, reload: reloadRates } = useAsyncData(
    () => adminService.listRateCards({ clientId }),
    [clientId]
  );

  const invoices = invRes?.data || [];
  const rateCards = rateRes?.data || [];

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      const cid = genForm.clientId || (clientId !== "ALL" ? clientId : clients[0]?._id);
      const res = await adminService.generateInvoice({ clientId: cid, billingPeriod: genForm.billingPeriod });
      pushToast?.(`Generated draft GST invoice ${res.data.invoiceNumber}`);
      setGenOpen(false);
      reloadInvs();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleFinalize = async (inv, e) => {
    e?.stopPropagation();
    try {
      await adminService.finalizeInvoice(inv._id);
      pushToast?.(`Finalised invoice ${inv.invoiceNumber}`);
      reloadInvs();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if (!payInv) return;
    try {
      await adminService.recordPayment(payInv._id, payForm);
      pushToast?.(`Recorded payment for ${payInv.invoiceNumber}`);
      setPayInv(null);
      reloadInvs();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  const handleUpdateRate = async (card) => {
    try {
      await adminService.updateRateCard(card.clientId?._id || card.clientId, {
        storagePerPalletPerDayInr: Number(card.storagePerPalletPerDayInr) + 2,
      });
      pushToast?.(`Updated pallet storage rate for ${card.clientId?.name}`);
      reloadRates();
    } catch (err) {
      pushToast?.(err.message, "error");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Billing & Client Invoicing"
        subtitle="Configure contractual 3PL rate cards, compute billable entries, and issue 18% GST invoices in INR"
        actions={
          <button
            type="button"
            onClick={() => {
              setGenForm((f) => ({ ...f, clientId: clientId !== "ALL" ? clientId : clients[0]?._id || "" }));
              setGenOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-90"
          >
            <span className="material-symbols-outlined text-title-lg">receipt_long</span>
            Generate Billing Entries
          </button>
        }
      />

      <ErrorBanner message={error} onRetry={reloadInvs} />

      <div className="border-b border-outline-variant flex items-center gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 font-label text-label-md whitespace-nowrap border-b-2 ${
              tab === t ? "border-primary text-primary" : "border-transparent text-text-secondary"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Client Billing & Invoices" && (
        <DataTable
          loading={loading}
          rows={invoices}
          onRowClick={(r) => setViewInv(r)}
          columns={[
            { key: "invoiceNumber", label: "Invoice #", render: (r) => <span className="font-mono text-primary font-semibold">{r.invoiceNumber}</span> },
            { key: "clientId", label: "Client", render: (r) => r.clientId?.name || "—" },
            { key: "billingPeriod", label: "Billing Period" },
            { key: "storageChargesInr", label: "Storage", align: "right", render: (r) => formatInr(r.storageChargesInr) },
            { key: "inboundChargesInr", label: "Inbound", align: "right", render: (r) => formatInr(r.inboundChargesInr) },
            { key: "outboundChargesInr", label: "Outbound", align: "right", render: (r) => formatInr(r.outboundChargesInr) },
            { key: "taxAmountInr", label: "Tax (18% GST)", align: "right", render: (r) => formatInr(r.taxAmountInr) },
            { key: "totalAmountInr", label: "Total Amount", align: "right", render: (r) => <span className="font-semibold">{formatInr(r.totalAmountInr)}</span> },
            { key: "status", label: "Invoice Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "actions",
              label: "Actions",
              sortable: false,
              render: (r) => (
                <div className="flex items-center gap-1.5">
                  {r.status === "Draft" && (
                    <button type="button" onClick={(e) => handleFinalize(r, e)} className="px-2.5 py-1 rounded border border-primary text-primary text-label-sm">
                      Finalise
                    </button>
                  )}
                  {r.status !== "Paid" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPayInv(r);
                        setPayForm({ amountInr: Math.max(0, r.totalAmountInr - (r.paidAmountInr || 0)), paymentReference: "UTR-HDFC2026" });
                      }}
                      className="px-2.5 py-1 rounded bg-primary-soft text-primary text-label-sm"
                    >
                      Record Payment
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === "Client Rate Cards" && (
        <DataTable
          rows={rateCards}
          columns={[
            { key: "clientId", label: "Client", render: (r) => r.clientId?.name || "—" },
            { key: "storagePerPalletPerDayInr", label: "Storage / Pallet / Day", align: "right", render: (r) => formatInr(r.storagePerPalletPerDayInr) },
            { key: "inboundPerUnitInr", label: "Inbound / Unit", align: "right", render: (r) => formatInr(r.inboundPerUnitInr) },
            { key: "outboundPickPackPerOrderInr", label: "Outbound Pick/Pack", align: "right", render: (r) => formatInr(r.outboundPickPackPerOrderInr) },
            { key: "barcodeLabelPerUnitInr", label: "Barcode Label", align: "right", render: (r) => formatInr(r.barcodeLabelPerUnitInr) },
            { key: "gstRatePercent", label: "GST %", align: "right", render: (r) => `${r.gstRatePercent}%` },
            { key: "sacCode", label: "SAC Code", render: (r) => <span className="font-mono">{r.sacCode}</span> },
            {
              key: "action",
              label: "Adjust Tariff",
              sortable: false,
              render: (r) => (
                <button type="button" onClick={() => handleUpdateRate(r)} className="px-2.5 py-1 rounded border border-outline-variant text-label-sm hover:border-primary">
                  +₹2 Storage
                </button>
              ),
            },
          ]}
        />
      )}

      {tab === "Billing Configuration" && (
        <div className="bg-surface border border-outline-variant rounded-md p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant">
            <div className="font-label text-label-md text-primary">Indian GST Tax Split</div>
            <p className="text-body-sm text-on-surface-variant mt-1">CGST 9% + SGST 9% (18% Total) under SAC 996729 for 3PL Warehousing & Storage.</p>
          </div>
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant">
            <div className="font-label text-label-md text-primary">Invoice Prefix</div>
            <p className="font-mono text-body-md mt-1">INV-2026-XXXX</p>
          </div>
          <div className="p-4 rounded bg-surface-container-low border border-outline-variant">
            <div className="font-label text-label-md text-primary">Default Currency</div>
            <p className="text-body-md mt-1">INR (₹) • Indian Numbering Format</p>
          </div>
        </div>
      )}

      {tab === "Outstanding & Credit Notes" && (
        <DataTable
          rows={invoices.filter((i) => i.status !== "Paid")}
          columns={[
            { key: "invoiceNumber", label: "Invoice #", render: (r) => <span className="font-mono text-primary">{r.invoiceNumber}</span> },
            { key: "clientId", label: "Client", render: (r) => r.clientId?.name || "—" },
            { key: "totalAmountInr", label: "Billed", align: "right", render: (r) => formatInr(r.totalAmountInr) },
            { key: "paidAmountInr", label: "Paid", align: "right", render: (r) => formatInr(r.paidAmountInr) },
            { key: "balance", label: "Outstanding", align: "right", render: (r) => <span className="text-error font-semibold">{formatInr(r.totalAmountInr - (r.paidAmountInr || 0))}</span> },
            { key: "dueDate", label: "Due Date", render: (r) => formatDate(r.dueDate) },
            { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      )}

      <Modal open={genOpen} title="Generate Sample Billing Entries & Draft Invoice" onClose={() => setGenOpen(false)}>
        <form onSubmit={handleGenerate} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Client *</label>
            <select value={genForm.clientId} onChange={(e) => setGenForm({ ...genForm, clientId: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant bg-surface">
              {clients.map((c) => <option key={c._id} value={c._id}>{c.clientCode} • {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">Billing Period</label>
            <input value={genForm.billingPeriod} onChange={(e) => setGenForm({ ...genForm, billingPeriod: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setGenOpen(false)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Generate Draft Invoice</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(payInv)} title={`Record Client Payment — ${payInv?.invoiceNumber || ""}`} onClose={() => setPayInv(null)}>
        <form onSubmit={handlePayment} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-label-sm mb-1">Amount Received (INR)</label>
            <input type="number" min={1} value={payForm.amountInr} onChange={(e) => setPayForm({ ...payForm, amountInr: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
          </div>
          <div>
            <label className="block font-label text-label-sm mb-1">UTR / NEFT Reference</label>
            <input value={payForm.paymentReference} onChange={(e) => setPayForm({ ...payForm, paymentReference: e.target.value })} className="w-full px-3 py-2 rounded border border-outline-variant font-mono" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayInv(null)} className="px-4 py-2 rounded border border-outline-variant">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-secondary text-on-secondary font-label">Confirm Payment</button>
          </div>
        </form>
      </Modal>

      <Drawer open={Boolean(viewInv)} title={`Tax Invoice — ${viewInv?.invoiceNumber || ""}`} subtitle={`${viewInv?.clientId?.name || ""} • GSTIN ${viewInv?.clientId?.gstin || ""}`} onClose={() => setViewInv(null)} width="max-w-xl">
        {viewInv && (
          <div className="flex flex-col gap-4">
            <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between">
              <div>
                <div className="font-label text-label-sm text-text-secondary">Billing Period</div>
                <div className="font-headline text-title-lg text-primary">{viewInv.billingPeriod}</div>
              </div>
              <StatusBadge status={viewInv.status} />
            </div>
            <div className="divide-y divide-outline-variant border border-outline-variant rounded">
              {(viewInv.lineItems || []).map((li, i) => (
                <div key={i} className="px-4 py-2.5 flex items-center justify-between gap-2 text-body-sm">
                  <div>
                    <div className="font-medium">{li.description}</div>
                    <div className="font-mono text-[11px] text-text-secondary">SAC {li.sacCode} • Qty {li.quantity} × {formatInr(li.unitRateInr)}</div>
                  </div>
                  <div className="font-mono font-semibold">{formatInr(li.amountInr)}</div>
                </div>
              ))}
            </div>
            <div className="p-4 rounded border border-outline-variant space-y-1 text-body-md">
              <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{formatInr(viewInv.subtotalInr)}</span></div>
              <div className="flex justify-between text-text-secondary"><span>CGST (9%) + SGST (9%)</span><span className="font-mono">{formatInr(viewInv.taxAmountInr)}</span></div>
              <div className="flex justify-between font-headline text-title-lg text-primary pt-2 border-t border-outline-variant">
                <span>Total Invoice Amount</span>
                <span className="font-mono">{formatInr(viewInv.totalAmountInr)}</span>
              </div>
            </div>
            <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded bg-primary text-on-primary font-label">
              Download / Print GST PDF
            </button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
