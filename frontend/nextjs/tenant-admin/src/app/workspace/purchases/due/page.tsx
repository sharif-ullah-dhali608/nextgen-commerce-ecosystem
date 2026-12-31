"use client";

import { useEffect, useState } from "react";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { procurementApi, PurchaseRecord } from "@/lib/api-client";

export default function DuePurchasesPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("purchase-due");
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);

  useEffect(() => {
    procurementApi.listPurchases().then((res) => setPurchases(res.filter((p) => Number(p.due_amount) > 0))).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <section className="ece-glass-card rounded-3xl p-6">
        <h1 className="ece-title-gradient text-xl font-bold">Due Invoices</h1>
        <div className="mt-4 space-y-2.5">
          {purchases.length === 0 ? (
            <p className="text-xs text-slate-300">No due purchase invoices found.</p>
          ) : (
            purchases.map((p) => (
              <div key={p.id} className="ece-glass-panel flex items-center justify-between rounded-2xl p-4 text-xs">
                <div>
                  <p className="font-mono font-semibold text-cyan-200">{p.reference_no}</p>
                  <p className="text-slate-300">{p.supplier_name} · {p.purchase_date}</p>
                </div>
                <span className="rounded-full bg-rose-500/20 px-3 py-1 font-semibold text-rose-200">Due: {p.due_amount}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </WorkspaceShell>
  );
}
