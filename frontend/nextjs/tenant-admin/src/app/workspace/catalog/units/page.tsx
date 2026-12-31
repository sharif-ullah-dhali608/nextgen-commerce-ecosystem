"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { GlassDataTable } from "@/components/workspace/GlassDataTable";
import { StatusConfirmModal } from "@/components/workspace/StatusConfirmModal";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { catalogApi, UnitItem } from "@/lib/api-client";

export default function UnitsPage() {
  const router = useRouter();
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [items, setItems] = useState<UnitItem[]>([]);
  const [section, setSection] = useState<WorkspaceSectionId>("units");
  const [statusTarget, setStatusTarget] = useState<UnitItem | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    catalogApi.listUnits().then(setItems).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <GlassDataTable
        title="Unit List"
        addHref="/workspace/catalog/units/add"
        rows={items}
        searchFilter={(u, q) => u.name.toLowerCase().includes(q) || u.short_name.toLowerCase().includes(q)}
        csvFilename="units.csv"
        csvHeader="ID,UNIT NAME,CODE NAME,STATUS"
        csvRow={(u) => `${u.id},"${u.name}",${u.short_name},${u.status ? "Active" : "Inactive"}`}
        columns={[
          { key: "id", header: "ID", render: (_r, idx) => <span className="font-mono text-slate-300">{idx + 1}</span> },
          { key: "name", header: "Unit Name", render: (u) => <span className="font-semibold text-white">{u.name}</span> },
          { key: "code", header: "Code Name", render: (u) => <span className="font-mono text-cyan-200">{u.short_name}</span> },
          {
            key: "status",
            header: "Status",
            render: (u) => (
              <button
                type="button"
                onClick={() => setStatusTarget(u)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition hover:brightness-110 ${
                  u.status
                    ? "border-emerald-300/35 bg-emerald-400/15 text-emerald-200"
                    : "border-rose-300/35 bg-rose-400/15 text-rose-200"
                }`}
              >
                • {u.status ? "Active" : "Inactive"}
              </button>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            align: "right",
            render: (u) => (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  title="Edit"
                  onClick={() => router.push("/workspace/catalog/units/add")}
                  className="rounded-lg border border-teal-300/35 bg-teal-400/15 px-2 py-1 text-[11px] text-teal-200 hover:bg-teal-400/25"
                >
                  ✎
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={async () => {
                    await catalogApi.deleteUnit(u.id);
                    setItems((p) => p.filter((x) => x.id !== u.id));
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
            const updated = await catalogApi.updateUnit(statusTarget.id, { status: !statusTarget.status });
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
