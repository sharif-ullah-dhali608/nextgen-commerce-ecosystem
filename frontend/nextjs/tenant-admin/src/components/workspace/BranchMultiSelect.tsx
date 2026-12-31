"use client";

import { useState } from "react";
import { Branch } from "@/lib/api-client";

interface BranchMultiSelectProps {
  label?: string;
  branches: Branch[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function BranchMultiSelect({
  label = "Available Branches / Stores",
  branches,
  selectedIds,
  onChange,
}: BranchMultiSelectProps) {
  const [search, setSearch] = useState("");
  const filtered = branches.filter((b) =>
    b.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const allSelected = branches.length > 0 && selectedIds.length === branches.length;

  return (
    <div className="ece-glass-panel rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-200">
          {label}
        </span>
        <button
          type="button"
          onClick={() => onChange(allSelected ? [] : branches.map((b) => b.id))}
          className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
        >
          {allSelected ? "Clear All" : "Select All"}
        </button>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter branches..."
        className="ece-glass-input mt-2.5 w-full rounded-xl border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-cyan-100/40 outline-none"
      />

      <div className="mt-2.5 max-h-36 space-y-1.5 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="text-[11px] text-slate-400">No branches found. Create one in Organization.</p>
        ) : (
          filtered.map((b) => {
            const checked = selectedIds.includes(b.id);
            return (
              <label
                key={b.id}
                className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs text-slate-200 hover:bg-white/5"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    onChange(
                      checked ? selectedIds.filter((id) => id !== b.id) : [...selectedIds, b.id]
                    )
                  }
                  className="h-3.5 w-3.5 accent-teal-400"
                />
                <span className="truncate">{b.name}</span>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}
