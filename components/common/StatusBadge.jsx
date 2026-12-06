"use client";

const STATUS_MAP = {
  Active: "bg-success-container text-on-success-container",
  Available: "bg-success-container text-on-success-container",
  Completed: "bg-success-container text-on-success-container",
  Passed: "bg-success-container text-on-success-container",
  "Approved & Released": "bg-success-container text-on-success-container",
  "GRN Completed": "bg-success-container text-on-success-container",
  "Packed & Sealed": "bg-success-container text-on-success-container",
  Delivered: "bg-success-container text-on-success-container",
  Paid: "bg-success-container text-on-success-container",
  Reconciled: "bg-success-container text-on-success-container",
  Printed: "bg-success-container text-on-success-container",
  "On Duty": "bg-success-container text-on-success-container",
  Success: "bg-success-container text-on-success-container",
  "Inspected - Good": "bg-success-container text-on-success-container",

  Pending: "bg-warning-container text-on-warning-container",
  "Pending Allocation": "bg-warning-container text-on-warning-container",
  "Pending QC": "bg-warning-container text-on-warning-container",
  "Put-away Pending": "bg-warning-container text-on-warning-container",
  "Partially Allocated": "bg-warning-container text-on-warning-container",
  "Partially Paid": "bg-warning-container text-on-warning-container",
  "Low Stock": "bg-warning-container text-on-warning-container",
  "Near Expiry": "bg-warning-container text-on-warning-container",
  "Hold for Review": "bg-warning-container text-on-warning-container",
  "Recount Needed": "bg-warning-container text-on-warning-container",
  "Pending Approval": "bg-warning-container text-on-warning-container",
  Draft: "bg-surface-container text-on-surface-variant",
  Scheduled: "bg-surface-container text-on-surface-variant",
  Queued: "bg-warning-container text-on-warning-container",

  "In Transit": "bg-info-container text-on-info-container",
  Arrived: "bg-info-container text-on-info-container",
  Receiving: "bg-info-container text-on-info-container",
  Allocated: "bg-info-container text-on-info-container",
  Picking: "bg-info-container text-on-info-container",
  Picked: "bg-info-container text-on-info-container",
  Packing: "bg-info-container text-on-info-container",
  Packed: "bg-info-container text-on-info-container",
  Dispatched: "bg-info-container text-on-info-container",
  "In Progress": "bg-info-container text-on-info-container",
  Verifying: "bg-info-container text-on-info-container",
  "Ready for Dispatch": "bg-primary-soft text-primary",
  "Handed Over": "bg-info-container text-on-info-container",
  Finalised: "bg-info-container text-on-info-container",
  Generated: "bg-info-container text-on-info-container",
  Reprinted: "bg-primary-soft text-primary",
  Reserved: "bg-primary-soft text-primary",

  Damaged: "bg-error-container text-on-error-container",
  Quarantined: "bg-error-container text-on-error-container",
  Rejected: "bg-error-container text-on-error-container",
  Failed: "bg-error-container text-on-error-container",
  Denied: "bg-error-container text-on-error-container",
  Cancelled: "bg-error-container text-on-error-container",
  Inactive: "bg-error-container text-on-error-container",
  Suspended: "bg-error-container text-on-error-container",
  Blocked: "bg-error-container text-on-error-container",
  Exception: "bg-error-container text-on-error-container",
  Overdue: "bg-error-container text-on-error-container",
  "Short Pick": "bg-error-container text-on-error-container",
  "Short Picked": "bg-error-container text-on-error-container",
  "Inspected - Damaged": "bg-error-container text-on-error-container",
  "Inspected - Expired": "bg-error-container text-on-error-container",
};

export default function StatusBadge({ status }) {
  const cls = STATUS_MAP[status] || "bg-surface-container text-on-surface-variant";
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {status || "Unknown"}
    </span>
  );
}
