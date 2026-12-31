"use client";

import { useEffect, useState } from "react";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { procurementApi, PurchaseRecord } from "@/lib/api-client";

export default function PurchaseLogsPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("purchase-logs");
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);

  useEffect(() => {
    procurementApi.listPurchases().then(setPurchases).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <section className="ece-glass-card rounded-3xl p-6">
        <h1 className="ece-title-gradient text-xl font-bold">Purchase Activity Logs</h1>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase tracking-wider text-cyan-200/80">
              <tr>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Reference Invoice</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {purchases.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.04]">
                  <td className="px-4 py-3 text-slate-300">{new Date(p.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">PAYMENT</span></td>
                  <td className="px-4 py-3 font-mono text-cyan-200">#{p.reference_no}</td>
                  <td className="px-4 py-3 text-white">{p.supplier_name}</td>
                  <td className="px-4 py-3 uppercase text-slate-200">{p.payment_method}</td>
                  <td className="px-4 py-3 font-semibold text-white">{p.amount_paid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </WorkspaceShell>
  );
}
