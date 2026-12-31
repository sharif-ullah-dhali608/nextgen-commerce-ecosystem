"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { ApiClientError, catalogApi } from "@/lib/api-client";

export default function AddBrandPage() {
  const router = useRouter();
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("add-brand");
  const [name, setName] = useState("");
  const [codeName, setCodeName] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await catalogApi.uploadImage(file);
      setThumbnail(uploaded.url);
    } catch {
      setError("Failed to upload brand logo.");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await catalogApi.createBrand({ name, code_name: codeName, thumbnail, details, status, sort_order: sortOrder });
      router.push("/workspace/catalog/brands");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to save brand.");
    }
  }

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <form onSubmit={handleSubmit} className="ece-glass-card space-y-4 rounded-3xl p-6">
        <h1 className="ece-title-gradient text-2xl font-bold">Add Brand</h1>
        {error && <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="brand-name" className="mb-1.5 block text-xs font-medium text-slate-200">Brand Name <span className="text-rose-400">*</span></label>
            <input id="brand-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Samsung" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="brand-code" className="mb-1.5 block text-xs font-medium text-slate-200">Code Name <span className="text-rose-400">*</span></label>
            <input id="brand-code" required value={codeName} onChange={(e) => setCodeName(e.target.value)} placeholder="e.g. SAM" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="brand-sort" className="mb-1.5 block text-xs font-medium text-slate-200">Sort Order</label>
            <input id="brand-sort" type="number" value={sortOrder} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setSortOrder(Number(e.target.value))} className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col">
            <label className="mb-1.5 block text-xs font-medium text-slate-200">Brand Logo (Image Upload)</label>
            <div className="flex h-36 items-center gap-4 rounded-2xl border border-dashed border-cyan-300/40 bg-white/[0.04] p-4">
              <label className="flex h-full flex-1 cursor-pointer flex-col items-center justify-center text-center transition hover:opacity-90">
                <span className="text-xs font-semibold text-white">Click to upload image</span>
                <span className="mt-0.5 text-[10px] text-cyan-200/70">PNG, JPG, JPEG, WebP, SVG</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {thumbnail && (
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-white/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbnail} alt="Brand preview" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setThumbnail("")} className="absolute right-1 top-1 rounded bg-slate-950/80 px-1 text-[10px] text-rose-300">✕</button>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col">
            <label htmlFor="brand-details" className="mb-1.5 block text-xs font-medium text-slate-200">Details</label>
            <textarea id="brand-details" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Brand details..." className="ece-glass-input h-36 w-full resize-none rounded-2xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-200"><input type="checkbox" checked={status} onChange={(e) => setStatus(e.target.checked)} className="accent-teal-400" /> Active Operations</label>
        <div className="flex justify-center pt-2">
          <button type="submit" className="ece-save-btn rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-8 py-2.5 text-xs font-semibold text-slate-950">Save Brand</button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
