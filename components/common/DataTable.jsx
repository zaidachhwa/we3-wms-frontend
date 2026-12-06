"use client";
import { useState, useMemo } from "react";

export default function DataTable({
  columns,
  rows = [],
  rowKey = "_id",
  pageSize = 10,
  emptyMessage = "No matching records found.",
  onRowClick,
  loading = false,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    return [...rows].sort((a, b) => {
      const col = columns.find((c) => c.key === sortKey);
      const va = col?.sortValue ? col.sortValue(a) : a[sortKey];
      const vb = col?.sortValue ? col.sortValue(b) : b[sortKey];
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setPage(1);
  };

  if (loading) {
    return (
      <div className="bg-surface border border-outline-variant rounded-md p-8 flex items-center justify-center gap-3 text-on-surface-variant">
        <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <span className="font-body text-body-md">Loading records...</span>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && toggleSort(col.key)}
                  className={`px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider whitespace-nowrap ${
                    col.sortable !== false ? "cursor-pointer hover:text-primary select-none" : ""
                  } ${col.align === "right" ? "text-right" : ""}`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {sortKey === col.key && (
                      <span className="material-symbols-outlined text-body-md">
                        {sortDir === "asc" ? "arrow_upward" : "arrow_downward"}
                      </span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-body-md text-on-surface-variant">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, idx) => (
                <tr
                  key={row[rowKey] || idx}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`hover:bg-surface-container-low transition-colors ${onRowClick ? "cursor-pointer" : ""}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 font-body text-body-md text-on-surface whitespace-nowrap ${
                        col.align === "right" ? "text-right tabular-nums" : ""
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {sortedRows.length > pageSize && (
        <div className="px-4 py-3 border-t border-outline-variant bg-surface flex items-center justify-between gap-4">
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sortedRows.length)} of {sortedRows.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded border border-outline-variant text-label-sm font-label disabled:opacity-40 hover:bg-surface-container-low"
            >
              Prev
            </button>
            <span className="px-2 font-label text-label-sm text-primary tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded border border-outline-variant text-label-sm font-label disabled:opacity-40 hover:bg-surface-container-low"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
