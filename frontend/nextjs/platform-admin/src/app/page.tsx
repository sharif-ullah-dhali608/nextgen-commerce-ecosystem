"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PlatformShell } from "@/components/PlatformShell";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/WaterGlassBackdrop";
import {
  ApiClientError,
  platformApi,
  platformAuthStorage,
  PlatformTenant,
} from "@/lib/api-client";

export default function PlatformOverviewPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalTenant, setModalTenant] = useState<PlatformTenant | null>(null);
  const [nextStatus, setNextStatus] = useState<"active" | "suspended" | "archived">("suspended");
  const [reason, setReason] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    if (!platformAuthStorage.getToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await platformApi.listTenants({ search, status: statusFilter });
        if (!cancelled) {
          setTenants(res.tenants);
          setError(null);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
          platformAuthStorage.clear();
          router.replace("/login");
          return;
        }
        setError(err instanceof ApiClientError ? err.envelope.message : "Failed to load tenants.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, search, statusFilter]);

  async function handleStatusSubmit(e: FormEvent) {
    e.preventDefault();
    if (!modalTenant) return;
    emitWaterRipple();
    setSavingStatus(true);
    try {
      await platformApi.updateTenantStatus(modalTenant.id, { status: nextStatus, reason });
      setTenants((prev) =>
        prev.map((t) => (t.id === modalTenant.id ? { ...t, status: nextStatus } : t))
      );
      setModalTenant(null);
      setReason("");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to update status.");
    } finally {
      setSavingStatus(false);
    }
  }

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading platform overview...</div>
      </main>
    );
  }

  const activeCount = tenants.filter((t) => t.status === "active").length;
  const suspendedCount = tenants.filter((t) => t.status === "suspended").length;

  return (
    <PlatformShell>
      <div className="space-y-5">
        {/* KPI Strip */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="ece-glass-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-wider text-cyan-200/75">Total Tenants</p>
            <p className="mt-1 text-2xl font-bold text-white">{tenants.length}</p>
          </div>
          <div className="ece-glass-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-wider text-emerald-200/75">Active</p>
            <p className="mt-1 text-2xl font-bold text-emerald-300">{activeCount}</p>
          </div>
          <div className="ece-glass-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-wider text-rose-200/75">Suspended</p>
            <p className="mt-1 text-2xl font-bold text-rose-300">{suspendedCount}</p>
          </div>
        </section>

        {/* Tenant Table */}
        <section className="ece-glass-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="ece-title-gradient text-xl font-bold">Tenant Directory</h1>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tenants..."
                className="ece-glass-input rounded-xl border border-white/20 px-3 py-1.5 text-xs text-white placeholder:text-cyan-100/45 outline-none"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-white/20 bg-slate-950/60 px-3 py-1.5 text-xs text-white outline-none"
              >
                <option value="" className="bg-slate-900">All Statuses</option>
                <option value="active" className="bg-slate-900">Active</option>
                <option value="suspended" className="bg-slate-900">Suspended</option>
                <option value="archived" className="bg-slate-900">Archived</option>
              </select>
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-100">
              {error}
            </div>
          )}

          <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] uppercase tracking-wider text-cyan-200/80">
                <tr>
                  <th className="px-4 py-3">Tenant</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Companies</th>
                  <th className="px-4 py-3">Branches</th>
                  <th className="px-4 py-3">Members</th>
                  <th className="px-4 py-3">Domains</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{t.name}</p>
                      <p className="font-mono text-[10px] text-cyan-200/75">{t.slug}</p>
                    </td>
                    <td className="px-4 py-3 uppercase">
                      <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold">
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">{t.companies_count}</td>
                    <td className="px-4 py-3">{t.branches_count}</td>
                    <td className="px-4 py-3">{t.members_count}</td>
                    <td className="px-4 py-3">{t.domains_count}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          emitWaterRipple();
                          setModalTenant(t);
                          setNextStatus(t.status === "active" ? "suspended" : "active");
                        }}
                        className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/25"
                      >
                        Change Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Status Transition Modal */}
      {modalTenant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="ece-glass-card w-full max-w-md rounded-3xl p-6">
            <h2 className="text-lg font-bold text-white">Update Tenant Status</h2>
            <p className="mt-1 text-xs text-slate-300">
              Tenant: <span className="font-semibold text-cyan-200">{modalTenant.name}</span>
            </p>

            <form onSubmit={handleStatusSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-200">New Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) =>
                    setNextStatus(e.target.value as "active" | "suspended" | "archived")
                  }
                  className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-sm text-white outline-none"
                >
                  <option value="active" className="bg-slate-900">ACTIVE</option>
                  <option value="suspended" className="bg-slate-900">SUSPENDED</option>
                  <option value="archived" className="bg-slate-900">ARCHIVED</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-200">
                  Audit Reason (required)
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Billing overdue or policy review"
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white placeholder:text-cyan-100/40 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalTenant(null)}
                  className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStatus}
                  className="rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950"
                >
                  {savingStatus ? "Saving..." : "Confirm Transition"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PlatformShell>
  );
}
