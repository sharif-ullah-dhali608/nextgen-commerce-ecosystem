"use client";

import { useState } from "react";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";

export default function PurchaseReturnsPage() {
  const { me, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("purchase-returns");

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <section className="ece-glass-card rounded-3xl p-6">
        <h1 className="ece-title-gradient text-xl font-bold">Purchase Return List</h1>
        <p className="mt-2 text-xs text-slate-300">No purchase returns recorded for the active tenant yet.</p>
      </section>
    </WorkspaceShell>
  );
}
