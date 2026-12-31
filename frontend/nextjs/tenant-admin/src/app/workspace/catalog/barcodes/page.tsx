"use client";

import { useEffect, useState } from "react";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { catalogApi, ProductItem } from "@/lib/api-client";

const LAYOUTS = [
  "40 LABELS (A4 - 4x10)",
  "30 LABELS (LETTER - 3x10)",
  "24 LABELS (A4 - 3x8)",
  "20 LABELS (LARGE - 2x10)",
  "18 LABELS (A4 - 3x6)",
  "14 LABELS (XL - 2x7)",
  "12 LABELS (A4 - 2x6)",
  "10 LABELS (XXL - 2x5)",
];

export default function BarcodesPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("barcodes");
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [picked, setPicked] = useState<Array<{ product: ProductItem; qty: number }>>([]);
  const [layout, setLayout] = useState(LAYOUTS[0]);
  const [showFields, setShowFields] = useState({
    siteName: true,
    productName: true,
    productCode: true,
    price: true,
    currency: true,
    unit: false,
    category: false,
    image: false,
  });
  const [generated, setGenerated] = useState(false);

  useEffect(() => {
    catalogApi.listProducts().then(setProducts).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <div className="space-y-5">
        <section className="ece-glass-card space-y-4 rounded-3xl p-6">
          <h1 className="ece-title-gradient text-2xl font-bold">Barcode Generate</h1>

          <div className="grid gap-4 sm:grid-cols-2">
            <select onChange={(e) => {
              const prod = products.find((p) => p.id === e.target.value);
              if (prod && !picked.some((x) => x.product.id === prod.id)) {
                setPicked((p) => [...p, { product: prod, qty: 4 }]);
              }
            }} value="" className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white">
              <option value="" className="bg-slate-900">+ Add Product by Name or Code...</option>
              {products.map((p) => <option key={p.id} value={p.id} className="bg-slate-900">{p.name} ({p.product_code})</option>)}
            </select>

            <select value={layout} onChange={(e) => setLayout(e.target.value)} className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white">
              {LAYOUTS.map((l) => <option key={l} value={l} className="bg-slate-900">{l}</option>)}
            </select>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-200">
            {Object.entries(showFields).map(([key, val]) => (
              <label key={key} className="flex items-center gap-1.5 capitalize">
                <input type="checkbox" checked={val} onChange={(e) => setShowFields((prev) => ({ ...prev, [key]: e.target.checked }))} className="accent-teal-400" />
                {key.replace(/([A-Z])/g, " $1")}
              </label>
            ))}
          </div>

          {picked.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[10px] uppercase text-cyan-200/80">
                  <tr><th className="px-3 py-2">Product Name with Code</th><th className="px-3 py-2">Unit Price</th><th className="px-3 py-2">Quantity</th><th className="px-3 py-2 text-right">Delete</th></tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {picked.map((item) => (
                    <tr key={item.product.id}>
                      <td className="px-3 py-2 font-semibold text-white">{item.product.name} ({item.product.product_code})</td>
                      <td className="px-3 py-2">{item.product.selling_price}</td>
                      <td className="px-3 py-2"><input type="number" min={1} value={item.qty} onChange={(e) => setPicked((prev) => prev.map((x) => x.product.id === item.product.id ? { ...x, qty: Number(e.target.value) } : x))} className="ece-glass-input w-20 rounded-lg border border-white/20 px-2 py-1 text-white" /></td>
                      <td className="px-3 py-2 text-right"><button type="button" onClick={() => setPicked((prev) => prev.filter((x) => x.product.id !== item.product.id))} className="text-rose-300">Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={() => setGenerated(true)} className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2 text-xs font-semibold text-slate-950">GENERATE LABELS</button>
            <button type="button" onClick={() => { setPicked([]); setGenerated(false); }} className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs text-white">RESET ALL</button>
          </div>
        </section>

        {generated && picked.length > 0 && (
          <section className="ece-glass-card rounded-3xl p-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold text-teal-200">Printable Preview ({layout})</p>
              <button type="button" onClick={() => window.print()} className="rounded-lg border border-cyan-300/40 bg-cyan-400/15 px-3 py-1 text-xs text-cyan-100">Print / Save PDF</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {picked.flatMap((item) =>
                Array.from({ length: Math.min(item.qty, 40) }).map((_, idx) => (
                  <div key={`${item.product.id}-${idx}`} className="rounded-xl border border-white/25 bg-white p-3 text-center text-slate-900">
                    {showFields.siteName && <p className="text-[9px] font-bold uppercase text-slate-500">{activeMembership?.tenant_name || "ECE Store"}</p>}
                    {showFields.productName && <p className="truncate text-xs font-bold">{item.product.name}</p>}
                    <svg viewBox="0 0 120 28" className="mx-auto my-1 h-7 w-28">
                      <rect x="4" y="2" width="3" height="24" fill="#0f172a" />
                      <rect x="10" y="2" width="1" height="24" fill="#0f172a" />
                      <rect x="14" y="2" width="4" height="24" fill="#0f172a" />
                      <rect x="22" y="2" width="2" height="24" fill="#0f172a" />
                      <rect x="28" y="2" width="5" height="24" fill="#0f172a" />
                      <rect x="37" y="2" width="2" height="24" fill="#0f172a" />
                      <rect x="44" y="2" width="3" height="24" fill="#0f172a" />
                      <rect x="52" y="2" width="4" height="24" fill="#0f172a" />
                      <rect x="61" y="2" width="2" height="24" fill="#0f172a" />
                      <rect x="68" y="2" width="5" height="24" fill="#0f172a" />
                      <rect x="78" y="2" width="2" height="24" fill="#0f172a" />
                      <rect x="85" y="2" width="3" height="24" fill="#0f172a" />
                      <rect x="93" y="2" width="4" height="24" fill="#0f172a" />
                      <rect x="102" y="2" width="2" height="24" fill="#0f172a" />
                      <rect x="108" y="2" width="4" height="24" fill="#0f172a" />
                    </svg>
                    {showFields.productCode && <p className="font-mono text-[10px]">{item.product.product_code}</p>}
                    {showFields.price && <p className="text-xs font-bold">{item.product.selling_price}</p>}
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </div>
    </WorkspaceShell>
  );
}
