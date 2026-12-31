"use client";

import { ReactNode, useMemo, useState } from "react";
import Link from "next/link";
import { emitWaterRipple } from "@/components/auth/WaterGlassBackdrop";

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T, index: number) => ReactNode;
}

interface GlassDataTableProps<T extends { id: string; status?: boolean }> {
  title: string;
  addHref: string;
  addLabel?: string;
  rows: T[];
  columns: DataColumn<T>[];
  searchFilter: (row: T, query: string) => boolean;
  csvFilename?: string;
  csvHeader?: string;
  csvRow?: (row: T) => string;
  showStatusFilter?: boolean;
}

export function GlassDataTable<T extends { id: string; status?: boolean }>({
  title,
  addHref,
  addLabel = "+ Add New",
  rows,
  columns,
  searchFilter,
  csvFilename = "export.csv",
  csvHeader,
  csvRow,
  showStatusFilter = true,
}: GlassDataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (statusFilter === "active" && row.status === false) return false;
      if (statusFilter === "inactive" && row.status !== false) return false;
      if (search.trim() && !searchFilter(row, search.trim().toLowerCase())) return false;
      return true;
    });
  }, [rows, statusFilter, search, searchFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function downloadFile(content: string, mime: string, filename: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportAction(type: "print" | "csv" | "excel" | "pdf" | "copy") {
    emitWaterRipple();
    setExportOpen(false);
    if (type === "print" || type === "pdf") {
      window.print();
      return;
    }
    if (!csvHeader || !csvRow) return;
    const content = `${csvHeader}\n${filtered.map(csvRow).join("\n")}`;
    if (type === "copy") {
      void navigator.clipboard?.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      return;
    }
    if (type === "excel") {
      downloadFile(content, "application/vnd.ms-excel", csvFilename.replace(/\.csv$/i, ".xls"));
      return;
    }
    downloadFile(content, "text/csv", csvFilename);
  }

  return (
    <section className="ece-glass-card space-y-5 rounded-3xl p-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="ece-title-gradient text-2xl font-bold">{title}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-300/80">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Total {filtered.length} entries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {csvHeader && csvRow && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                {copied ? "Copied ✓" : "Export ▾"}
              </button>
              {exportOpen && (
                <div className="absolute right-0 z-50 mt-1.5 w-36 rounded-2xl border border-cyan-300/35 bg-[#062b42]/95 p-1.5 shadow-2xl backdrop-blur-2xl">
                  {(
                    [
                      { id: "print", label: "Print" },
                      { id: "csv", label: "Csv" },
                      { id: "excel", label: "Excel" },
                      { id: "pdf", label: "Pdf" },
                      { id: "copy", label: "Copy" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleExportAction(opt.id)}
                      className="block w-full rounded-xl px-3 py-1.5 text-left text-xs text-slate-200 transition hover:bg-white/10 hover:text-white"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <Link
            href={addHref}
            onClick={() => emitWaterRipple()}
            className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:brightness-110"
          >
            {addLabel}
          </Link>
          {showStatusFilter && (
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "" | "active" | "inactive");
                setPage(1);
              }}
              className="rounded-xl border border-teal-300/35 bg-teal-500/20 px-3 py-2 text-xs font-semibold text-teal-100 outline-none"
            >
              <option value="" className="bg-slate-900 text-white">All Status</option>
              <option value="active" className="bg-slate-900 text-white">Active</option>
              <option value="inactive" className="bg-slate-900 text-white">Inactive</option>
            </select>
          )}
        </div>
      </div>

      {/* Show Entries + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200">
          <span className="text-[11px] uppercase tracking-wider text-slate-300">Show</span>
          <select
            aria-label="Entries per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="bg-transparent font-semibold text-white outline-none"
          >
            <option value={10} className="bg-slate-900">10</option>
            <option value={25} className="bg-slate-900">25</option>
            <option value={50} className="bg-slate-900">50</option>
          </select>
          <span className="text-[11px] uppercase tracking-wider text-slate-300">Entries</span>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search records..."
          className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none sm:w-64"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 text-center text-slate-300">
                  No matching records found.
                </td>
              </tr>
            ) : (
              paged.map((row, idx) => (
                <tr key={row.id} className="transition hover:bg-white/[0.04]">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""}`}
                    >
                      {col.render(row, (safePage - 1) * pageSize + idx)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <p>
          Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to{" "}
          {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} entries
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 disabled:opacity-40"
          >
            ‹
          </button>
          <span className="rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 px-3 py-1 font-semibold text-slate-950">
            {safePage}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 disabled:opacity-40"
          >
            ›
          </button>
        </div>
      </div>
    </section>
  );
}
