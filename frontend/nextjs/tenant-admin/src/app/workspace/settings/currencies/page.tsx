"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { GlassDataTable } from "@/components/workspace/GlassDataTable";
import { StatusConfirmModal } from "@/components/workspace/StatusConfirmModal";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { catalogApi, CurrencyItem } from "@/lib/api-client";

export default function CurrenciesPage() {
  const router = useRouter();
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [items, setItems] = useState<CurrencyItem[]>([]);
  const [section, setSection] = useState<WorkspaceSectionId>("currencies");
  const [statusTarget, setStatusTarget] = useState<CurrencyItem | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    catalogApi.listCurrencies().then(setItems).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <GlassDataTable
        title="Currency List"
        addHref="/workspace/settings/currencies/add"
        rows={items}
        searchFilter={(c, q) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)}
        csvFilename="currencies.csv"
        csvHeader="ID,CURRENCY NAME,CODE,SYMBOL LEFT,SYMBOL RIGHT,DECIMAL PLACE,STORES,STATUS"
        csvRow={(c) => `${c.id},"${c.name}",${c.code},"${c.symbol_left}","${c.symbol_right}",${c.decimal_place},${c.active_branches.length},${c.status ? "Active" : "Inactive"}`}
        columns={[
          { key: "id", header: "ID", render: (_r, idx) => <span className="font-mono text-slate-300">{idx + 1}</span> },
          { key: "name", header: "Currency Name", render: (c) => <span className="font-semibold text-white">{c.name}</span> },
          { key: "code", header: "Code", render: (c) => <span className="font-mono text-cyan-200">{c.code}</span> },
          { key: "symL", header: "Symbol Left", render: (c) => c.symbol_left || "—" },
          { key: "symR", header: "Symbol Right", render: (c) => c.symbol_right || "—" },
          { key: "dec", header: "Decimal Place", render: (c) => c.decimal_place },
          {
            key: "stores",
            header: "Stores",
            render: (c) => (
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-indigo-400/20 px-2 text-[11px] font-semibold text-indigo-200">
                {c.active_branches.length}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (c) => (
              <button
                type="button"
                onClick={() => setStatusTarget(c)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition hover:brightness-110 ${
                  c.status
                    ? "border-emerald-300/35 bg-emerald-400/15 text-emerald-200"
                    : "border-rose-300/35 bg-rose-400/15 text-rose-200"
                }`}
              >
                • {c.status ? "Active" : "Inactive"}
              </button>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            align: "right",
            render: (c) => (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  title="Edit"
                  onClick={() => router.push("/workspace/settings/currencies/add")}
                  className="rounded-lg border border-teal-300/35 bg-teal-400/15 px-2 py-1 text-[11px] text-teal-200 hover:bg-teal-400/25"
                >
                  ✎
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={async () => {
                    await catalogApi.deleteCurrency(c.id);
                    setItems((p) => p.filter((x) => x.id !== c.id));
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
            const updated = await catalogApi.updateCurrency(statusTarget.id, { status: !statusTarget.status });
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
