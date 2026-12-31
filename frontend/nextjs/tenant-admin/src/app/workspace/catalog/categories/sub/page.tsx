"use client";

import { FormEvent, useEffect, useState } from "react";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { SearchableSelect } from "@/components/workspace/SearchableSelect";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { ApiClientError, catalogApi, CategoryItem } from "@/lib/api-client";

export default function SubCategoriesPage() {
  const { me, branches, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("sub-categories");
  const [allCategories, setAllCategories] = useState<CategoryItem[]>([]);
  const [name, setName] = useState("");
  const [mainCategoryId, setMainCategoryId] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [thumbnail, setThumbnail] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    catalogApi.listCategories().then(setAllCategories).catch(() => {});
  }, []);

  const rootCategories = allCategories.filter((c) => !c.parent_category);
  const subCategories = allCategories.filter((c) => c.parent_category && rootCategories.some((r) => r.id === c.parent_category));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    if (!mainCategoryId) {
      setError("Please select a Main Category.");
      return;
    }
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    try {
      const created = await catalogApi.createCategory({
        name,
        code: `SUB-${Math.floor(1000 + Math.random() * 9000)}`,
        slug,
        parent_category: mainCategoryId,
        thumbnail,
        available_branches: branches.map((b) => b.id),
        status: true,
        visibility_on_pos: true,
        sort_order: sortOrder,
      });
      setAllCategories((prev) => [...prev, created]);
      setName("");
      setThumbnail("");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to save sub category.");
    }
  }

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  const filtered = subCategories.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="ece-glass-card space-y-4 rounded-3xl p-6">
          <h1 className="ece-title-gradient text-2xl font-bold">Sub Category Setup</h1>
          {error && <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-200">Sub Category Name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="New Sub Category" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
            </div>
            <SearchableSelect label="Main Category" required placeholder="Select main category" options={rootCategories.map((c) => ({ value: c.id, label: c.name }))} value={mainCategoryId} onChange={setMainCategoryId} />
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-200">Priority</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs text-white">
              Upload Logo
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const res = await catalogApi.uploadImage(file);
                  setThumbnail(res.url);
                }
              }} />
            </label>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2 text-xs font-semibold text-slate-950">Submit</button>
          </div>
        </form>

        <section className="ece-glass-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-white">Sub Category List ({filtered.length})</h2>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Sub Category..." className="ece-glass-input rounded-xl border border-white/20 px-3 py-1.5 text-xs text-white outline-none" />
          </div>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase text-cyan-200/80">
                <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Main Category</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3 font-semibold text-white">{s.name}</td>
                    <td className="px-4 py-3 text-cyan-200">{s.parent_name}</td>
                    <td className="px-4 py-3">{s.sort_order}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={async () => { await catalogApi.deleteCategory(s.id); setAllCategories((p) => p.filter((x) => x.id !== s.id)); }} className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] text-rose-200">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}
