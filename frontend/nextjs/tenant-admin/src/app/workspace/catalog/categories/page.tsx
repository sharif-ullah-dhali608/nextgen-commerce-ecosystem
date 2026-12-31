"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { catalogApi, CategoryItem } from "@/lib/api-client";

export default function CategoriesPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [items, setItems] = useState<CategoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [section, setSection] = useState<WorkspaceSectionId>("categories");

  useEffect(() => {
    let cancelled = false;
    catalogApi.listCategories().then((res) => !cancelled && setItems(res)).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading categories...</div>
      </main>
    );
  }

  const filtered = items.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <WorkspaceShell
      user={me?.user ?? null}
      activeTenantId={me?.active_tenant_id ?? null}
      activeMembership={activeMembership}
      activeSection={section}
      onSelectSection={setSection}
      onLogout={handleLogout}
    >
      <div className="ece-glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="ece-title-gradient text-2xl font-bold">Categories</h1>
            <p className="mt-1 text-xs text-slate-300">Organize catalog hierarchy &amp; POS visibility</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="ece-glass-input rounded-xl border border-white/20 px-3 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none"
            />
            <Link
              href="/workspace/catalog/categories/add"
              onClick={() => emitWaterRipple()}
              className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              + Add Category
            </Link>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase tracking-wider text-cyan-200/80">
              <tr>
                <th className="px-4 py-3">Image</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Parent</th>
                <th className="px-4 py-3">POS</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.04]">
                  <td className="px-4 py-2.5">
                    {c.thumbnail ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={c.thumbnail} alt={c.name} className="h-8 w-8 rounded-lg border border-white/15 object-cover" />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[10px] text-cyan-200">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-cyan-200">{c.code}</td>
                  <td className="px-4 py-3 font-semibold text-white">{c.name}</td>
                  <td className="px-4 py-3 text-slate-300">{c.parent_name || "Root"}</td>
                  <td className="px-4 py-3">{c.visibility_on_pos ? "Visible" : "Hidden"}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-emerald-300/35 bg-emerald-400/15 px-2 py-0.5 text-[10px] text-emerald-200">
                      {c.status ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await catalogApi.deleteCategory(c.id);
                        setItems((p) => p.filter((x) => x.id !== c.id));
                      }}
                      className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] text-rose-200"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </WorkspaceShell>
  );
}
