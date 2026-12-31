"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { catalogApi, ProductItem } from "@/lib/api-client";

export default function StockAlertPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("stock-alert");
  const [lowStock, setLowStock] = useState<ProductItem[]>([]);

  useEffect(() => {
    catalogApi
      .listProducts()
      .then((res) =>
        setLowStock(res.filter((p) => Number(p.current_stock) <= Number(p.alert_quantity)))
      )
      .catch(() => {});
  }, []);

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center">
        <WaterGlassBackdrop />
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
      <section className="ece-glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="ece-title-gradient text-2xl font-bold">Stock Alert</h1>
            <p className="mt-1 text-xs text-slate-300">
              Products at or below their configured alert quantity
            </p>
          </div>
          <Link
            href="/workspace/purchases/add"
            className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            + Restock via Purchase
          </Link>
        </div>

        <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase tracking-wider text-cyan-200/80">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Current Stock</th>
                <th className="px-4 py-3">Alert Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {lowStock.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-300">
                    All products are above their alert threshold.
                  </td>
                </tr>
              ) : (
                lowStock.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3 font-mono text-cyan-200">{p.product_code}</td>
                    <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                    <td className="px-4 py-3 text-slate-300">{p.category_name}</td>
                    <td className="px-4 py-3 font-bold text-amber-300">
                      {p.current_stock} {p.unit_name}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{p.alert_quantity}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </WorkspaceShell>
  );
}
