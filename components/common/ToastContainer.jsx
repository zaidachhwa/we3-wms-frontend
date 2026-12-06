"use client";

export default function ToastContainer({ toasts = [], onDismiss }) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => {
        const tone =
          t.type === "error"
            ? "bg-error text-on-error border-error"
            : t.type === "warning"
              ? "bg-warning text-on-warning border-warning"
              : "bg-primary text-on-primary border-primary";
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-md border shadow-lg ${tone}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-title-lg shrink-0">
                {t.type === "error" ? "error" : t.type === "warning" ? "warning" : "check_circle"}
              </span>
              <span className="font-label text-label-md truncate">{t.message}</span>
            </div>
            <button type="button" onClick={() => onDismiss(t.id)} className="opacity-80 hover:opacity-100">
              <span className="material-symbols-outlined text-title-md">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
