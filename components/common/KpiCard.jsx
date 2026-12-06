"use client";

export default function KpiCard({ label, value, subtitle, icon, tone = "primary", onClick }) {
  const iconTone =
    tone === "orange"
      ? "bg-secondary-container text-on-secondary-container"
      : tone === "success"
        ? "bg-success-container text-on-success-container"
        : tone === "warning"
          ? "bg-warning-container text-on-warning-container"
          : tone === "error"
            ? "bg-error-container text-on-error-container"
            : "bg-primary-soft text-primary";

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`bg-surface border border-outline-variant rounded-md p-4 flex items-start justify-between gap-3 text-left transition-colors ${
        onClick ? "hover:border-primary cursor-pointer" : ""
      }`}
    >
      <div className="flex flex-col gap-1 min-w-0">
        <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">{label}</span>
        <span className="font-headline text-headline-lg text-on-surface tabular-nums truncate">{value}</span>
        {subtitle && <span className="font-body text-body-sm text-on-surface-variant truncate">{subtitle}</span>}
      </div>
      {icon && (
        <div className={`w-10 h-10 rounded-md shrink-0 flex items-center justify-center ${iconTone}`}>
          <span className="material-symbols-outlined text-headline-md">{icon}</span>
        </div>
      )}
    </Wrapper>
  );
}
