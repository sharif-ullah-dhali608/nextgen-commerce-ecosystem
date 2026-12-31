"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import {
  ApiClientError,
  authApi,
  authStorage,
  Branch,
  Company,
  MeResponse,
  orgApi,
  Warehouse,
} from "@/lib/api-client";

export default function OrganizationPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<WorkspaceSectionId>("organization");

  const [companyName, setCompanyName] = useState("");
  const [branchCompanyId, setBranchCompanyId] = useState("");
  const [branchName, setBranchName] = useState("");
  const [branchCode, setBranchCode] = useState("");
  const [whCompanyId, setWhCompanyId] = useState("");
  const [whBranchId, setWhBranchId] = useState("");
  const [whName, setWhName] = useState("");
  const [whCode, setWhCode] = useState("");

  useEffect(() => {
    if (!authStorage.getAccessToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [meRes, compRes, branchRes, whRes] = await Promise.all([
          authApi.me(),
          orgApi.listCompanies(),
          orgApi.listBranches(),
          orgApi.listWarehouses(),
        ]);
        if (!cancelled) {
          setMe(meRes);
          setCompanies(compRes.companies);
          setBranches(branchRes.branches);
          setWarehouses(whRes.warehouses);
          const firstCo = compRes.companies[0]?.id || "";
          setBranchCompanyId(firstCo);
          setWhCompanyId(firstCo);
          setError(null);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 401) {
          authStorage.clear();
          router.replace("/login");
          return;
        }
        setError(err instanceof ApiClientError ? err.envelope.message : "Failed to load organization.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleCreateCompany(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setNotice(null);
    try {
      const created = await orgApi.createCompany(companyName);
      setCompanies((prev) => [created, ...prev]);
      setCompanyName("");
      if (!branchCompanyId) setBranchCompanyId(created.id);
      if (!whCompanyId) setWhCompanyId(created.id);
      setNotice(`Company "${created.name}" created.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to create company.");
    }
  }

  async function handleCreateBranch(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setNotice(null);
    try {
      const created = await orgApi.createBranch({
        company: branchCompanyId,
        name: branchName,
        code: branchCode,
      });
      setBranches((prev) => [created, ...prev]);
      setBranchName("");
      setBranchCode("");
      setNotice(`Branch "${created.name}" created.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to create branch.");
    }
  }

  async function handleCreateWarehouse(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setNotice(null);
    try {
      const created = await orgApi.createWarehouse({
        company: whCompanyId,
        branch: whBranchId || null,
        name: whName,
        code: whCode,
      });
      setWarehouses((prev) => [created, ...prev]);
      setWhName("");
      setWhCode("");
      setNotice(`Warehouse "${created.name}" created.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to create warehouse.");
    }
  }

  const activeMembership =
    me?.memberships.find((m) => m.tenant_id === me.active_tenant_id) ?? me?.memberships[0];

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading organization...</div>
      </main>
    );
  }

  return (
    <WorkspaceShell
      user={me?.user ?? null}
      activeTenantId={me?.active_tenant_id ?? null}
      activeMembership={activeMembership}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onLogout={() => {
        authStorage.clear();
        router.replace("/login");
      }}
    >
      <div className="space-y-5">
        <section className="ece-glass-card rounded-3xl p-6">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-300">
            Organization Hierarchy · Phase 2B
          </p>
          <h1 className="ece-title-gradient mt-1 text-2xl font-bold">
            Companies, Branches &amp; Warehouses
          </h1>
          <p className="mt-1 text-xs text-slate-200/80">
            Manage multi-company legal entities, retail branches, and fulfillment warehouses under
            strict tenant RLS.
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-100">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-100">
              {notice}
            </div>
          )}
        </section>

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Companies */}
          <section className="ece-glass-card rounded-3xl p-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Companies ({companies.length})
            </h2>
            <form onSubmit={handleCreateCompany} className="mt-3 flex gap-2">
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="New company name"
                className="ece-glass-input min-w-0 flex-1 rounded-xl border border-white/20 px-3 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950"
              >
                Add
              </button>
            </form>
            <div className="mt-4 space-y-2">
              {companies.map((c) => (
                <div key={c.id} className="ece-glass-panel rounded-2xl p-3 text-xs">
                  <p className="font-semibold text-white">{c.name}</p>
                  <p className="mt-0.5 text-[10px] uppercase text-emerald-300">
                    {c.is_active ? "Active" : "Inactive"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Branches */}
          <section className="ece-glass-card rounded-3xl p-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Branches ({branches.length})
            </h2>
            <form onSubmit={handleCreateBranch} className="mt-3 space-y-2">
              <select
                value={branchCompanyId}
                onChange={(e) => setBranchCompanyId(e.target.value)}
                required
                className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900">
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="Branch name"
                  className="ece-glass-input min-w-0 flex-1 rounded-xl border border-white/20 px-3 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none"
                />
                <input
                  type="text"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  placeholder="Code"
                  className="ece-glass-input w-20 rounded-xl border border-white/20 px-2.5 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950"
                >
                  Add
                </button>
              </div>
            </form>
            <div className="mt-4 space-y-2">
              {branches.map((b) => (
                <div key={b.id} className="ece-glass-panel rounded-2xl p-3 text-xs">
                  <p className="font-semibold text-white">
                    {b.name} {b.code ? <span className="font-mono text-cyan-300">({b.code})</span> : null}
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase text-teal-300">
                    {b.is_active ? "Active" : "Inactive"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Warehouses */}
          <section className="ece-glass-card rounded-3xl p-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Warehouses ({warehouses.length})
            </h2>
            <form onSubmit={handleCreateWarehouse} className="mt-3 space-y-2">
              <select
                value={whCompanyId}
                onChange={(e) => setWhCompanyId(e.target.value)}
                required
                className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900">
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={whBranchId}
                onChange={(e) => setWhBranchId(e.target.value)}
                className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none"
              >
                <option value="" className="bg-slate-900">
                  No specific branch
                </option>
                {branches
                  .filter((b) => !whCompanyId || b.company_id === whCompanyId)
                  .map((b) => (
                    <option key={b.id} value={b.id} className="bg-slate-900">
                      {b.name}
                    </option>
                  ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  placeholder="Warehouse name"
                  className="ece-glass-input min-w-0 flex-1 rounded-xl border border-white/20 px-3 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none"
                />
                <input
                  type="text"
                  value={whCode}
                  onChange={(e) => setWhCode(e.target.value)}
                  placeholder="Code"
                  className="ece-glass-input w-20 rounded-xl border border-white/20 px-2.5 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950"
                >
                  Add
                </button>
              </div>
            </form>
            <div className="mt-4 space-y-2">
              {warehouses.map((w) => (
                <div key={w.id} className="ece-glass-panel rounded-2xl p-3 text-xs">
                  <p className="font-semibold text-white">
                    {w.name} {w.code ? <span className="font-mono text-cyan-300">({w.code})</span> : null}
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase text-emerald-300">
                    {w.is_active ? "Active" : "Inactive"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}
