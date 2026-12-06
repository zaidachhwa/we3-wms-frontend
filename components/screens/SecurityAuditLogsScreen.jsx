"use client";
import { useState } from "react";
import { adminService } from "@/services/wmsService";
import { useAsyncData } from "@/hooks/useWms";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { ErrorBanner, PageHeader } from "@/components/common/StateViews";
import { formatDateTime } from "@/utils/format";

const CATEGORIES = [
  "ALL",
  "Login History",
  "User Activity",
  "Stock Movement Audit",
  "Approval History",
  "Adjustment History",
  "Barcode Print History",
  "Data Export History",
  "API Activity",
];

export default function SecurityAuditLogsScreen() {
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");

  const { data, loading, error, reload } = useAsyncData(
    () => adminService.listAuditLogs({ category, search }),
    [category, search]
  );

  const logs = data?.data || [];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Security & Audit Logs"
        subtitle="Immutable compliance log of authentication events, RBAC denials, stock movements, and exports"
      />

      <ErrorBanner message={error} onRetry={reload} />

      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded border font-label text-label-sm ${
              category === c ? "bg-primary text-on-primary border-primary" : "bg-surface border-outline-variant text-on-surface"
            }`}
          >
            {c === "ALL" ? "All Events" : c}
          </button>
        ))}
      </div>

      <div className="bg-surface border border-outline-variant rounded-md p-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search user, action, or reference ID..."
          className="w-full px-3 py-1.5 rounded border border-outline-variant text-body-md focus:border-primary focus:outline-none"
        />
      </div>

      <DataTable
        loading={loading}
        rows={logs}
        columns={[
          { key: "eventId", label: "Event ID", render: (r) => <span className="font-mono text-primary">{r.eventId}</span> },
          { key: "userName", label: "User" },
          { key: "userRole", label: "Role" },
          { key: "action", label: "Action" },
          { key: "module", label: "Module" },
          { key: "referenceId", label: "Reference ID", render: (r) => <span className="font-mono text-mono-sm">{r.referenceId || "—"}</span> },
          { key: "timestamp", label: "Timestamp", render: (r) => formatDateTime(r.timestamp) },
          { key: "ipAddress", label: "IP Address", render: (r) => <span className="font-mono text-mono-sm">{r.ipAddress}</span> },
          { key: "result", label: "Result", render: (r) => <StatusBadge status={r.result} /> },
        ]}
      />
    </div>
  );
}
