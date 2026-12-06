"use client";

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="bg-error-container border border-error/30 text-on-error-container rounded-md px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-title-lg">error</span>
        <span className="font-body text-body-md">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1 rounded bg-surface text-on-surface border border-outline-variant font-label text-label-sm hover:bg-surface-container-low"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <h1 className="font-headline text-headline-lg text-primary">{title}</h1>
        {subtitle && <p className="font-body text-body-md text-on-surface-variant">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
