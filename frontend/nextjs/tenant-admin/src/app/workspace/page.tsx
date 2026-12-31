"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { ApiClientError, authApi, authStorage, MeResponse } from "@/lib/api-client";

const PHASE2_LABELS: Partial<Record<WorkspaceSectionId, string>> = {
  pos: "Point of Sale (POS Terminal)",
  sell: "Sell & Checkout",
  giftcard: "Giftcard Management",
  installment: "Installment Plans",
  products: "Products & Variants",
  quotations: "B2B Quotations",
  purchases: "Purchases & Procurement",
  transfer: "Stock Transfer",
  customers: "Customers & CRM",
  suppliers: "Suppliers",
  "payment-methods": "Payment Methods",
};

export default function WorkspacePage() {
  const router = useRouter();
  const [data, setData] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<WorkspaceSectionId>("overview");

  const loadMe = useCallback(
    async (tenantIdOverride?: string) => {
      setError(null);
      setLoading(true);
      try {
        const res = await authApi.me(tenantIdOverride);
        setData(res);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          authStorage.clear();
          router.replace("/login");
          return;
        }
        if (err instanceof ApiClientError) {
          setError(`${err.envelope.message} (${err.envelope.code})`);
        } else {
          setError("Failed to load workspace context.");
        }
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (!authStorage.getAccessToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await authApi.me();
        if (!cancelled) {
          setData(res);
          setError(null);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 401) {
          authStorage.clear();
          router.replace("/login");
          return;
        }
        if (err instanceof ApiClientError) {
          setError(`${err.envelope.message} (${err.envelope.code})`);
        } else {
          setError("Failed to load workspace context.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  function handleSwitchTenant(tenantId: string) {
    emitWaterRipple();
    authStorage.setActiveCompanyId("");
    authStorage.setActiveBranchId("");
    authStorage.setActiveTenantId(tenantId);
    loadMe(tenantId);
  }

  function handleLogout() {
    emitWaterRipple();
    authStorage.clear();
    router.replace("/login");
  }

  const activeMembership =
    data?.memberships.find((m) => m.tenant_id === data.active_tenant_id) ?? data?.memberships[0];

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading workspace...</div>
      </main>
    );
  }

  const phase2Label = PHASE2_LABELS[activeSection];

  return (
    <WorkspaceShell
      user={data?.user ?? null}
      activeTenantId={data?.active_tenant_id ?? null}
      activeMembership={activeMembership}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onLogout={handleLogout}
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100 backdrop-blur-md"
          >
            {error}
          </div>
        )}

        {phase2Label ? (
          <section className="ece-glass-card rounded-3xl p-8">
            <span className="rounded-full border border-cyan-300/35 bg-cyan-400/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-200">
              Planned Domain Module
            </span>
            <h2 className="ece-title-gradient mt-4 text-2xl font-bold">{phase2Label}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-200/85">
              This module is wired into your collapsible ECE workspace shell and ready for Phase 2+
              implementation under tenant{" "}
              <span className="font-mono text-teal-300">
                {activeMembership?.tenant_slug || data?.active_tenant_id}
              </span>
              .
            </p>
            <button
              type="button"
              onClick={() => {
                emitWaterRipple();
                setActiveSection("overview");
              }}
              className="mt-5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110"
            >
              Back to Workspace Overview
            </button>
          </section>
        ) : (
          data && (
            <>
              {/* Compact Top Stat / Status Strip */}
              <section
                aria-label="Workspace summary"
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <div className="ece-glass-card rounded-2xl p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-cyan-200/75">
                    Active Workspace
                  </p>
                  <p className="mt-1.5 truncate text-base font-bold text-white">
                    {activeMembership?.tenant_name || "Unassigned"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-300/80">
                    {activeMembership?.company_name || "No company"}
                  </p>
                </div>

                <div className="ece-glass-card rounded-2xl p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-cyan-200/75">
                    Role &amp; Access
                  </p>
                  <p className="mt-1.5 text-base font-bold text-teal-300">
                    {activeMembership?.role_name || "Member"}
                  </p>
                  <p className="mt-0.5 text-xs uppercase text-slate-300/80">
                    Status: {activeMembership?.tenant_status || "ACTIVE"}
                  </p>
                </div>

                <div className="ece-glass-card rounded-2xl p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-cyan-200/75">
                    Isolation Guard
                  </p>
                  <p className="mt-1.5 text-base font-bold text-emerald-300">
                    PostgreSQL RLS Active
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300/80">X-Tenant-ID Enforced</p>
                </div>

                <div className="ece-glass-card rounded-2xl p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-cyan-200/75">
                    Memberships
                  </p>
                  <p className="mt-1.5 text-base font-bold text-white">
                    {data.memberships.length} Workspace{data.memberships.length === 1 ? "" : "s"}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-cyan-200/80">
                    {activeMembership?.tenant_slug || "—"}
                  </p>
                </div>
              </section>

              {/* Balanced 2-Column Detail Grid */}
              <div className="grid gap-5 lg:grid-cols-12">
                {(activeSection === "overview" || activeSection === "security") && (
                  <section
                    className={`ece-glass-card rounded-3xl p-6 ${
                      activeSection === "security" ? "lg:col-span-12" : "lg:col-span-5"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
                        Authenticated User &amp; Tenant Context
                      </h2>
                      <span className="rounded-full border border-emerald-300/35 bg-emerald-400/15 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                        PostgreSQL RLS Active
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="ece-glass-panel rounded-2xl p-3.5">
                        <p className="text-[11px] text-slate-300/75">Full Name</p>
                        <p className="mt-1 text-sm font-semibold text-white">
                          {data.user.full_name}
                        </p>
                      </div>

                      <div className="ece-glass-panel rounded-2xl p-3.5">
                        <p className="text-[11px] text-slate-300/75">Email</p>
                        <p className="mt-1 truncate text-sm font-semibold text-white">
                          {data.user.email}
                        </p>
                      </div>

                      <div className="ece-glass-panel rounded-2xl p-3.5">
                        <p className="text-[11px] text-slate-300/75">Active X-Tenant-ID</p>
                        <p className="mt-1 break-all font-mono text-xs text-cyan-300">
                          {data.active_tenant_id || "None"}
                        </p>
                      </div>
                    </div>

                    {activeSection === "security" && (
                      <p className="mt-4 text-sm leading-relaxed text-slate-200/85">
                        Every API request attaches your JWT Bearer token and{" "}
                        <code className="rounded bg-slate-950/60 px-1.5 py-0.5 text-xs text-cyan-300">
                          X-Tenant-ID
                        </code>
                        . The Django middleware verifies tenant status in Redis and sets{" "}
                        <code className="rounded bg-slate-950/60 px-1.5 py-0.5 text-xs text-cyan-300">
                          app.current_tenant_id
                        </code>{" "}
                        for PostgreSQL Row-Level Security.
                      </p>
                    )}
                  </section>
                )}

                {(activeSection === "overview" || activeSection === "tenants") && (
                  <section
                    className={`ece-glass-card rounded-3xl p-6 ${
                      activeSection === "tenants" ? "lg:col-span-12" : "lg:col-span-7"
                    }`}
                  >
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
                      Memberships (Tenant / Company / Role)
                    </h2>

                    <div className="mt-4 space-y-3">
                      {data.memberships.map((m) => {
                        const isActive = m.tenant_id === data.active_tenant_id;
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                              isActive
                                ? "border-teal-300/50 bg-gradient-to-r from-emerald-400/15 to-cyan-400/15"
                                : "ece-glass-panel hover:border-white/25"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-white">
                                {m.tenant_name} <span className="text-cyan-300/60">/</span>{" "}
                                {m.company_name}
                              </p>
                              <p className="mt-1 text-xs text-slate-200/80">
                                Role:{" "}
                                <span className="font-medium text-teal-300">{m.role_name}</span> ·
                                Status: <span className="uppercase">{m.tenant_status}</span> · Slug:{" "}
                                <span className="font-mono text-cyan-200">{m.tenant_slug}</span>
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSwitchTenant(m.tenant_id)}
                              disabled={isActive}
                              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                                isActive
                                  ? "cursor-default bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950"
                                  : "border border-white/20 bg-white/10 text-white hover:border-teal-300/50 hover:bg-teal-400/20"
                              }`}
                            >
                              {isActive ? "Active Tenant" : "Switch Tenant"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            </>
          )
        )}
      </div>
    </WorkspaceShell>
  );
}
