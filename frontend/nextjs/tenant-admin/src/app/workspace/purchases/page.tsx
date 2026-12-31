"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { procurementApi, PurchaseRecord } from "@/lib/api-client";

export default function PurchaseListPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("purchase-list");
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    procurementApi.listPurchases().then(setPurchases).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  const filtered = purchases.filter(
    (p) =>
      p.reference_no.toLowerCase().includes(search.toLowerCase()) ||
      p.supplier_name.toLowerCase().includes(search.toLowerCase())
  );

  const grandTotal = filtered.reduce((s, p) => s + Number(p.payable_amount || 0), 0);
  const totalPaid = filtered.reduce((s, p) => s + Number(p.amount_paid || 0), 0);
  const totalDue = filtered.reduce((s, p) => s + Number(p.due_amount || 0), 0);

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <div className="space-y-5">
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="ece-glass-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-wider text-cyan-200/75">Grand Total</p>
            <p className="mt-1 text-xl font-bold text-white">{grandTotal.toFixed(2)}</p>
          </div>
          <div className="ece-glass-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-wider text-emerald-200/75">Total Paid</p>
            <p className="mt-1 text-xl font-bold text-emerald-300">{totalPaid.toFixed(2)}</p>
          </div>
          <div className="ece-glass-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-wider text-rose-200/75">Total Due</p>
            <p className="mt-1 text-xl font-bold text-rose-300">{totalDue.toFixed(2)}</p>
          </div>
        </section>

        <section className="ece-glass-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="ece-title-gradient text-xl font-bold">Purchase List</h1>
            <div className="flex gap-2">
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice or supplier..." className="ece-glass-input rounded-xl border border-white/20 px-3 py-1.5 text-xs text-white outline-none" />
              <Link href="/workspace/purchases/add" className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950">+ Add New</Link>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase tracking-wider text-cyan-200/80">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Invoice ID</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3 text-slate-300">{p.purchase_date}</td>
                    <td className="px-4 py-3 font-mono text-cyan-200">{p.reference_no}</td>
                    <td className="px-4 py-3 font-semibold text-white">{p.supplier_name}</td>
                    <td className="px-4 py-3 font-semibold text-white">{p.payable_amount}</td>
                    <td className="px-4 py-3 text-emerald-300">{p.amount_paid}</td>
                    <td className="px-4 py-3 text-amber-200">{p.due_amount}</td>
                    <td className="px-4 py-3 uppercase"><span className="rounded-full border border-emerald-300/35 bg-emerald-400/15 px-2 py-0.5 text-[10px] text-emerald-200">{p.status}</span></td>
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
