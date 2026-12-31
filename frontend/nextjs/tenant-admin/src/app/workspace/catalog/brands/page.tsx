"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { GlassDataTable } from "@/components/workspace/GlassDataTable";
import { StatusConfirmModal } from "@/components/workspace/StatusConfirmModal";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { BrandItem, catalogApi } from "@/lib/api-client";

export default function BrandsPage() {
  const router = useRouter();
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [items, setItems] = useState<BrandItem[]>([]);
  const [section, setSection] = useState<WorkspaceSectionId>("brands");
  const [statusTarget, setStatusTarget] = useState<BrandItem | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    catalogApi.listBrands().then(setItems).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <GlassDataTable
        title="Brand List"
        addHref="/workspace/catalog/brands/add"
        rows={items}
        searchFilter={(b, q) => b.name.toLowerCase().includes(q) || b.code_name.toLowerCase().includes(q)}
        csvFilename="brands.csv"
        csvHeader="ID,NAME,CODE NAME,DETAILS,STATUS"
        csvRow={(b) => `${b.id},"${b.name}",${b.code_name},"${b.details}",${b.status ? "Active" : "Inactive"}`}
        columns={[
          {
            key: "image",
            header: "Image",
            render: (b) =>
              b.thumbnail ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={b.thumbnail} alt={b.name} className="h-8 w-8 rounded-lg border border-white/15 object-cover" />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[10px] text-cyan-200">
                  {b.name.slice(0, 2).toUpperCase()}
                </div>
              ),
          },
          { key: "id", header: "ID", render: (_r, idx) => <span className="font-mono text-slate-300">{idx + 1}</span> },
          { key: "name", header: "Name", render: (b) => <span className="font-semibold text-white">{b.name}</span> },
          { key: "code", header: "Code Name", render: (b) => <span className="font-mono text-cyan-200">{b.code_name}</span> },
          { key: "details", header: "Details", render: (b) => <span className="text-slate-300">{b.details || "—"}</span> },
          {
            key: "status",
            header: "Status",
            render: (b) => (
              <button
                type="button"
                onClick={() => setStatusTarget(b)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition hover:brightness-110 ${
                  b.status
                    ? "border-emerald-300/35 bg-emerald-400/15 text-emerald-200"
                    : "border-rose-300/35 bg-rose-400/15 text-rose-200"
                }`}
              >
                • {b.status ? "Active" : "Inactive"}
              </button>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            align: "right",
            render: (b) => (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  title="Edit"
                  onClick={() => router.push("/workspace/catalog/brands/add")}
                  className="rounded-lg border border-teal-300/35 bg-teal-400/15 px-2 py-1 text-[11px] text-teal-200 hover:bg-teal-400/25"
                >
                  ✎
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={async () => {
                    await catalogApi.deleteBrand(b.id);
                    setItems((p) => p.filter((x) => x.id !== b.id));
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
            const updated = await catalogApi.updateBrand(statusTarget.id, { status: !statusTarget.status });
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
