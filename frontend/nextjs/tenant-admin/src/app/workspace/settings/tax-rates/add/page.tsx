"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { BranchMultiSelect } from "@/components/workspace/BranchMultiSelect";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { ApiClientError, catalogApi } from "@/lib/api-client";

export default function AddTaxRatePage() {
  const router = useRouter();
  const { me, branches, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("add-tax-rate");
  const [name, setName] = useState("");
  const [codeName, setCodeName] = useState("");
  const [ratePercent, setRatePercent] = useState("0");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [status, setStatus] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await catalogApi.createTaxRate({ name, code_name: codeName, rate_percent: ratePercent, available_branches: selectedBranches, status, sort_order: sortOrder });
      router.push("/workspace/settings/tax-rates");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to save tax rate.");
    }
  }

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <form onSubmit={handleSubmit} className="ece-glass-card space-y-4 rounded-3xl p-6">
        <h1 className="ece-title-gradient text-2xl font-bold">Add Tax Rate</h1>
        {error && <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tax-name" className="mb-1.5 block text-xs font-medium text-slate-200">Tax Name <span className="text-rose-400">*</span></label>
            <input id="tax-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Standard VAT 15%" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="tax-code" className="mb-1.5 block text-xs font-medium text-slate-200">Code Name <span className="text-rose-400">*</span></label>
            <input id="tax-code" required value={codeName} onChange={(e) => setCodeName(e.target.value)} placeholder="e.g. VAT15" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="tax-rate" className="mb-1.5 block text-xs font-medium text-slate-200">Rate (%) <span className="text-rose-400">*</span></label>
            <input id="tax-rate" type="number" step="0.01" required value={ratePercent} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setRatePercent(e.target.value)} className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="tax-sort" className="mb-1.5 block text-xs font-medium text-slate-200">Sort Order</label>
            <input id="tax-sort" type="number" value={sortOrder} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setSortOrder(Number(e.target.value))} className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
        </div>
        <BranchMultiSelect branches={branches} selectedIds={selectedBranches} onChange={setSelectedBranches} />
        <label className="flex items-center gap-2 text-xs text-slate-200"><input type="checkbox" checked={status} onChange={(e) => setStatus(e.target.checked)} className="accent-teal-400" /> Active Operations</label>
        <div className="flex justify-center pt-2">
          <button type="submit" className="ece-save-btn rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-8 py-2.5 text-xs font-semibold text-slate-950">Save Tax Rate</button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
