"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { GlassDataTable } from "@/components/workspace/GlassDataTable";
import { StatusConfirmModal } from "@/components/workspace/StatusConfirmModal";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { catalogApi, StorageBoxItem } from "@/lib/api-client";

export default function BoxesPage() {
  const router = useRouter();
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [items, setItems] = useState<StorageBoxItem[]>([]);
  const [section, setSection] = useState<WorkspaceSectionId>("boxes");
  const [statusTarget, setStatusTarget] = useState<StorageBoxItem | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    catalogApi.listBoxes().then(setItems).catch(() => {});
  }, []);

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <GlassDataTable
        title="Storage Box List"
        addHref="/workspace/catalog/boxes/add"
        rows={items}
        searchFilter={(b, q) => b.name.toLowerCase().includes(q) || b.code_name.toLowerCase().includes(q)}
        csvFilename="storage-boxes.csv"
        csvHeader="ID,BOX NAME,CODE,BARCODE,SHELF NO,TYPE,MAX CAP,BRANCHES,STATUS"
        csvRow={(b) => `${b.id},"${b.name}",${b.code_name},${b.barcode_id},${b.shelf_rack_number},${b.storage_type},${b.max_capacity_qty},${b.active_branches.length},${b.status ? "Active" : "Inactive"}`}
        columns={[
          { key: "id", header: "ID", render: (_r, idx) => <span className="font-mono text-slate-300">{idx + 1}</span> },
          { key: "name", header: "Box Name", render: (b) => <span className="font-semibold text-white">{b.name}</span> },
          { key: "code", header: "Code", render: (b) => <span className="font-mono text-cyan-200">{b.code_name}</span> },
          { key: "barcode", header: "Barcode", render: (b) => <span className="font-mono">{b.barcode_id}</span> },
          { key: "shelf", header: "Shelf No.", render: (b) => b.shelf_rack_number },
          { key: "type", header: "Type", render: (b) => <span className="capitalize">{b.storage_type}</span> },
          { key: "cap", header: "Max Cap.", render: (b) => b.max_capacity_qty },
          {
            key: "branches",
            header: "Branches",
            render: (b) => (
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-teal-400/20 px-2 text-[11px] font-semibold text-teal-200">
                {b.active_branches.length}
              </span>
            ),
          },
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
                  onClick={() => router.push("/workspace/catalog/boxes/add")}
                  className="rounded-lg border border-teal-300/35 bg-teal-400/15 px-2 py-1 text-[11px] text-teal-200 hover:bg-teal-400/25"
                >
                  ✎
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={async () => {
                    await catalogApi.deleteBox(b.id);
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
            const updated = await catalogApi.updateBox(statusTarget.id, { status: !statusTarget.status });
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
