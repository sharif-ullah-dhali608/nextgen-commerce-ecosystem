"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { BrandItem, catalogApi, CategoryItem, ProductItem } from "@/lib/api-client";

export default function ProductsPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [section, setSection] = useState<WorkspaceSectionId>("products");

  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  useEffect(() => {
    Promise.all([catalogApi.listProducts(), catalogApi.listCategories(), catalogApi.listBrands()])
      .then(([p, c, b]) => {
        setProducts(p);
        setCategories(c);
        setBrands(b);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (categoryId && p.category !== categoryId) return false;
      if (brandId && p.brand !== brandId) return false;
      if (statusFilter === "true" && !p.status) return false;
      if (statusFilter === "false" && p.status) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.product_code.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [products, categoryId, brandId, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function exportCsv() {
    const header = "CODE,NAME,CATEGORY,STOCK,PURCHASE,SELLING,ALERT QTY,STATUS\n";
    const rows = filtered.map((p) => `${p.product_code},"${p.name}","${p.category_name}",${p.current_stock},${p.purchase_price},${p.selling_price},${p.alert_quantity},${p.status ? "Active" : "Inactive"}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <div className="ece-glass-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="ece-title-gradient text-2xl font-bold">Products</h1>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportCsv} className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20">Export CSV</button>
            <Link href="/workspace/catalog/products/add" onClick={() => emitWaterRipple()} className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950">+ Add New</Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none">
            <option value="" className="bg-slate-900">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id} className="bg-slate-900">{c.name}</option>)}
          </select>
          <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none">
            <option value="" className="bg-slate-900">All Brands</option>
            {brands.map((b) => <option key={b.id} value={b.id} className="bg-slate-900">{b.name}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none">
            <option value="" className="bg-slate-900">All Status</option>
            <option value="true" className="bg-slate-900">Active</option>
            <option value="false" className="bg-slate-900">Inactive</option>
          </select>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search records..." className="ece-glass-input rounded-xl border border-white/20 px-3 py-2 text-xs text-white outline-none" />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span>Show</span>
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="rounded-lg border border-white/20 bg-slate-950/60 px-2 py-1 text-white">
            <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
          </select>
          <span>entries</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase tracking-wider text-cyan-200/80">
              <tr>
                <th className="px-3 py-3">Image</th><th className="px-3 py-3">Code</th><th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Category</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Purchase</th>
                <th className="px-3 py-3">Selling</th><th className="px-3 py-3">Alert Qty</th><th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {paged.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.04]">
                  <td className="px-3 py-2.5">
                    {p.thumbnail ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={p.thumbnail} alt={p.name} className="h-8 w-8 rounded-lg border border-white/15 object-cover" />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[10px] text-cyan-200">
                        {p.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-cyan-200">{p.product_code}</td>
                  <td className="px-3 py-2.5 font-semibold text-white">{p.name}</td>
                  <td className="px-3 py-2.5 text-slate-300">{p.category_name}</td>
                  <td className="px-3 py-2.5 font-semibold text-teal-200">{p.current_stock} {p.unit_name}</td>
                  <td className="px-3 py-2.5">{p.purchase_price}</td>
                  <td className="px-3 py-2.5 font-semibold text-white">{p.selling_price}</td>
                  <td className="px-3 py-2.5">{p.alert_quantity}</td>
                  <td className="px-3 py-2.5"><span className="rounded-full border border-emerald-300/35 bg-emerald-400/15 px-2 py-0.5 text-[10px] text-emerald-200">{p.status ? "Active" : "Inactive"}</span></td>
                  <td className="px-3 py-2.5 text-right">
                    <button type="button" onClick={async () => { await catalogApi.deleteProduct(p.id); setProducts((prev) => prev.filter((x) => x.id !== p.id)); }} className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] text-rose-200">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-300">
          <span>Page {safePage} of {totalPages}</span>
          <div className="flex gap-2">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40">Prev</button>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
