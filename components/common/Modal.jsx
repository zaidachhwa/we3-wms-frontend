"use client";

export function Modal({ open, title, subtitle, onClose, children, maxWidth = "max-w-2xl" }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
      <div className={`bg-surface border border-outline-variant rounded-lg w-full ${maxWidth} shadow-xl overflow-hidden my-auto`}>
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-title-lg text-primary">{title}</h2>
            {subtitle && <p className="font-body text-body-sm text-on-surface-variant">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-title-lg">close</span>
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({ open, title, subtitle, onClose, children, width = "max-w-lg" }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <div className={`bg-surface border-l border-outline-variant w-full ${width} h-full flex flex-col shadow-2xl`}>
        <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-headline text-title-lg text-primary truncate">{title}</h2>
            {subtitle && <p className="font-body text-body-sm text-on-surface-variant truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg">close</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", tone = "primary", onConfirm, onCancel, loading }) {
  if (!open) return null;
  const btnCls =
    tone === "danger"
      ? "bg-error text-on-error hover:opacity-90"
      : tone === "orange"
        ? "bg-secondary text-on-secondary hover:opacity-90"
        : "bg-primary text-on-primary hover:opacity-90";

  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <p className="font-body text-body-lg text-on-surface mb-6">{message}</p>
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className={`px-4 py-2 rounded font-label text-label-md disabled:opacity-50 ${btnCls}`}
        >
          {loading ? "Processing..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
