"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { GlassDataTable } from "@/components/workspace/GlassDataTable";
import { StatusConfirmModal } from "@/components/workspace/StatusConfirmModal";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { catalogApi, TaxRateItem } from "@/lib/api-client";

export default function TaxRatesPage() {
  const router = useRouter();
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [items, setItems] = useState<TaxRateItem[]>([]);
  const [section, setSection] = useState<WorkspaceSectionId>("tax-rates");
  const [statusTarget, setStatusTarget] = useState<TaxRateItem | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    catalogApi.listTaxRates().then(setItems).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <GlassDataTable
        title="Taxrate List"
        addHref="/workspace/settings/tax-rates/add"
        rows={items}
        searchFilter={(t, q) => t.name.toLowerCase().includes(q) || t.code_name.toLowerCase().includes(q)}
        csvFilename="tax-rates.csv"
        csvHeader="ID,TAXRATE NAME,CODE NAME,TAXRATE %,STATUS"
        csvRow={(t) => `${t.id},"${t.name}",${t.code_name},${t.rate_percent},${t.status ? "Active" : "Inactive"}`}
        columns={[
          { key: "id", header: "ID", render: (_r, idx) => <span className="font-mono text-slate-300">{idx + 1}</span> },
          { key: "name", header: "Taxrate Name", render: (t) => <span className="font-semibold text-white">{t.name}</span> },
          { key: "code", header: "Code Name", render: (t) => <span className="font-mono text-cyan-200">{t.code_name}</span> },
          { key: "rate", header: "Taxrate %", render: (t) => <span className="font-semibold text-teal-200">{t.rate_percent}</span> },
          {
            key: "status",
            header: "Status",
            render: (t) => (
              <button
                type="button"
                onClick={() => setStatusTarget(t)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition hover:brightness-110 ${
                  t.status
                    ? "border-emerald-300/35 bg-emerald-400/15 text-emerald-200"
                    : "border-rose-300/35 bg-rose-400/15 text-rose-200"
                }`}
              >
                • {t.status ? "Active" : "Inactive"}
              </button>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            align: "right",
            render: (t) => (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  title="Edit"
                  onClick={() => router.push("/workspace/settings/tax-rates/add")}
                  className="rounded-lg border border-teal-300/35 bg-teal-400/15 px-2 py-1 text-[11px] text-teal-200 hover:bg-teal-400/25"
                >
                  ✎
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={async () => {
                    await catalogApi.deleteTaxRate(t.id);
                    setItems((p) => p.filter((x) => x.id !== t.id));
                  }}
                  className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/25"
                >
                  🗑
                </button>
              </div>
            ),
          },
        ]}
      />
      <StatusConfirmModal
        open={Boolean(statusTarget)}
        isCurrentlyActive={Boolean(statusTarget?.status)}
        loading={updatingStatus}
        onCancel={() => setStatusTarget(null)}
        onConfirm={async () => {
          if (!statusTarget) return;
          setUpdatingStatus(true);
          try {
            const updated = await catalogApi.updateTaxRate(statusTarget.id, { status: !statusTarget.status });
            setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
            setStatusTarget(null);
          } finally {
            setUpdatingStatus(false);
          }
        }}
      />
    </WorkspaceShell>
  );
}
