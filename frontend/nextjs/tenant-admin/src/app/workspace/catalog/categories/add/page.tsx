"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { BranchMultiSelect } from "@/components/workspace/BranchMultiSelect";
import { SearchableSelect } from "@/components/workspace/SearchableSelect";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { ApiClientError, catalogApi, CategoryItem } from "@/lib/api-client";

export default function AddCategoryPage() {
  const router = useRouter();
  const { me, branches, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [section, setSection] = useState<WorkspaceSectionId>("add-category");

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [parentId, setParentId] = useState("");
  const [details, setDetails] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [status, setStatus] = useState(true);
  const [posVisible, setPosVisible] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  useEffect(() => {
    catalogApi.listCategories().then(setCategories).catch(() => {});
  }, []);

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await catalogApi.uploadImage(file);
      setThumbnail(uploaded.url);
    } catch {
      setError("Failed to upload category image.");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    try {
      await catalogApi.createCategory({
        name,
        code,
        slug,
        parent_category: parentId || null,
        details,
        thumbnail,
        available_branches: selectedBranches,
        status,
        visibility_on_pos: posVisible,
        sort_order: sortOrder,
      });
      router.push("/workspace/catalog/categories");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to save category.");
    }
  }

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading...</div>
      </main>
    );
  }

  return (
    <WorkspaceShell
      user={me?.user ?? null}
      activeTenantId={me?.active_tenant_id ?? null}
      activeMembership={activeMembership}
      activeSection={section}
      onSelectSection={setSection}
      onLogout={handleLogout}
    >
      <form onSubmit={handleSubmit} className="ece-glass-card space-y-5 rounded-3xl p-6">
        <h1 className="ece-title-gradient text-2xl font-bold">Add Category</h1>
        {error && <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="cat-name" className="mb-1.5 block text-xs font-medium text-slate-200">
              Category Name <span className="text-rose-400">*</span>
            </label>
            <input id="cat-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Electronics" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="cat-code" className="mb-1.5 block text-xs font-medium text-slate-200">
              Category Code <span className="text-rose-400">*</span>
            </label>
            <input id="cat-code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. ELEC" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="cat-slug" className="mb-1.5 block text-xs font-medium text-slate-200">
              Category Slug <span className="text-rose-400">*</span>
            </label>
            <input id="cat-slug" readOnly value={slug} placeholder="auto-generated-slug" className="ece-glass-input w-full rounded-xl border border-white/15 bg-slate-950/40 px-3.5 py-2.5 font-mono text-sm text-cyan-200 outline-none" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SearchableSelect
            label="Parent Category"
            placeholder="None / Root Category"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            value={parentId}
            onChange={setParentId}
          />
          <div>
            <label htmlFor="cat-sort" className="mb-1.5 block text-xs font-medium text-slate-200">
              Sort Order
            </label>
            <input
              id="cat-sort"
              type="number"
              value={sortOrder}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex flex-col">
            <label className="mb-1.5 block text-xs font-medium text-slate-200">
              Category Thumbnail (Image Upload)
            </label>
            <div className="flex h-40 items-center gap-3 rounded-2xl border border-dashed border-cyan-300/40 bg-white/[0.04] p-4">
              <label className="flex h-full flex-1 cursor-pointer flex-col items-center justify-center text-center transition hover:opacity-90">
                <span className="text-xs font-semibold text-white">Click to upload image</span>
                <span className="mt-0.5 text-[10px] text-cyan-200/70">PNG, JPG, JPEG, WebP, SVG</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {thumbnail && (
                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-white/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbnail} alt="Category preview" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setThumbnail("")} className="absolute right-1 top-1 rounded bg-slate-950/80 px-1 text-[10px] text-rose-300">✕</button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col">
            <label htmlFor="cat-details" className="mb-1.5 block text-xs font-medium text-slate-200">
              Category Details
            </label>
            <textarea id="cat-details" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Details..." className="ece-glass-input h-40 w-full resize-none rounded-2xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>

          <div className="flex flex-col">
            <span className="mb-1.5 block text-xs font-medium text-slate-200">
              Available Branches / Stores
            </span>
            <div className="h-40 overflow-y-auto [&>div]:h-full">
              <BranchMultiSelect label="Branches" branches={branches} selectedIds={selectedBranches} onChange={setSelectedBranches} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-xs text-slate-200">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={status} onChange={(e) => setStatus(e.target.checked)} className="accent-teal-400" />
            Active Operations
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={posVisible} onChange={(e) => setPosVisible(e.target.checked)} className="accent-teal-400" />
            Visible on Sales Screen (POS)
          </label>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <button type="submit" className="ece-save-btn rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-8 py-2.5 text-xs font-semibold text-slate-950">Save Category</button>
          <button type="button" onClick={() => router.back()} className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs text-white">Cancel</button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
