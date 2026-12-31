"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { ApiClientError, catalogApi } from "@/lib/api-client";

export default function AddUnitPage() {
  const router = useRouter();
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("add-unit");
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [status, setStatus] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    try {
      await catalogApi.createUnit({ name, short_name: shortName, status });
      router.push("/workspace/catalog/units");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to save unit.");
    }
  }

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <form onSubmit={handleSubmit} className="ece-glass-card space-y-4 rounded-3xl p-6">
        <h1 className="ece-title-gradient text-2xl font-bold">Add Unit</h1>
        {error && <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="unit-name" className="mb-1.5 block text-xs font-medium text-slate-200">Unit Name <span className="text-rose-400">*</span></label>
            <input id="unit-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pieces" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="unit-code" className="mb-1.5 block text-xs font-medium text-slate-200">Code Name <span className="text-rose-400">*</span></label>
            <input id="unit-code" required value={shortName} onChange={(e) => setShortName(e.target.value)} placeholder="e.g. pcs" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-200"><input type="checkbox" checked={status} onChange={(e) => setStatus(e.target.checked)} className="accent-teal-400" /> Units Status (Active Operations)</label>
        <div className="flex justify-center gap-3 pt-2">
          <button type="submit" className="ece-save-btn rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-8 py-2.5 text-xs font-semibold text-slate-950">Save Unit</button>
          <button type="button" onClick={() => router.back()} className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs text-white">Cancel</button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
