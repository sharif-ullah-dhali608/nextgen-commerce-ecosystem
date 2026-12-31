"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import {
  ApiClientError,
  authApi,
  authStorage,
  domainsApi,
  MeResponse,
  TenantDomain,
} from "@/lib/api-client";

const STATUS_BADGE: Record<TenantDomain["status"], string> = {
  verified: "border-emerald-300/40 bg-emerald-400/15 text-emerald-200",
  pending: "border-amber-300/40 bg-amber-400/15 text-amber-200",
  failed: "border-rose-300/40 bg-rose-400/15 text-rose-200",
};

export default function TenantDomainsPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [domains, setDomains] = useState<TenantDomain[]>([]);
  const [newDomain, setNewDomain] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<WorkspaceSectionId>("domains");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [meRes, domainsRes] = await Promise.all([authApi.me(), domainsApi.list()]);
      setMe(meRes);
      setDomains(domainsRes.domains);
      setError(null);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        authStorage.clear();
        router.replace("/login");
        return;
      }
      if (err instanceof ApiClientError) {
        setError(`${err.envelope.message} (${err.envelope.code})`);
      } else {
        setError("Failed to load tenant domains.");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!authStorage.getAccessToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [meRes, domainsRes] = await Promise.all([authApi.me(), domainsApi.list()]);
        if (!cancelled) {
          setMe(meRes);
          setDomains(domainsRes.domains);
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
          setError("Failed to load tenant domains.");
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

  async function handleAddDomain(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const created = await domainsApi.create(newDomain);
      setDomains((prev) => [created, ...prev]);
      setNewDomain("");
      setNotice(`Added ${created.domain}. Configure the DNS TXT & CNAME records below to verify.`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`${err.envelope.message} (${err.envelope.code})`);
      } else {
        setError("Unable to add custom domain.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerify(domainId: string) {
    emitWaterRipple();
    setError(null);
    setNotice(null);
    setBusyId(domainId);
    try {
      const updated = await domainsApi.verify(domainId);
      setDomains((prev) => prev.map((d) => (d.id === domainId ? updated : d)));
      setNotice(`Verified ${updated.domain} successfully.`);
    } catch (err) {
      await loadData();
      if (err instanceof ApiClientError) {
        setError(`${err.envelope.message} (${err.envelope.code})`);
      } else {
        setError("DNS verification failed.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleSetPrimary(domainId: string) {
    emitWaterRipple();
    setError(null);
    setNotice(null);
    setBusyId(domainId);
    try {
      const updated = await domainsApi.setPrimary(domainId);
      setDomains((prev) =>
        prev.map((d) => ({
          ...d,
          is_primary: d.id === updated.id,
        }))
      );
      setNotice(`${updated.domain} is now your primary workspace domain.`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(`${err.envelope.message} (${err.envelope.code})`);
      } else {
        setError("Unable to update primary domain.");
      }
    } finally {
      setBusyId(null);
    }
  }

  function handleCopy(value: string) {
    emitWaterRipple();
    void navigator.clipboard?.writeText(value);
    setCopiedToken(value);
    setTimeout(() => setCopiedToken(null), 1800);
  }

  function handleLogout() {
    emitWaterRipple();
    authStorage.clear();
    router.replace("/login");
  }

  const activeMembership =
    me?.memberships.find((m) => m.tenant_id === me.active_tenant_id) ?? me?.memberships[0];

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading domain settings...</div>
      </main>
    );
  }

  const pendingOrCustom = domains.find((d) => d.domain_type === "custom") ?? domains[0];

  return (
    <WorkspaceShell
      user={me?.user ?? null}
      activeTenantId={me?.active_tenant_id ?? null}
      activeMembership={activeMembership}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onLogout={handleLogout}
    >
      <div className="space-y-5">
        {/* Header & Add Custom Domain Form */}
        <section className="ece-glass-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-300">
                Tenant Settings · Phase 2A
              </p>
              <h1 className="ece-title-gradient mt-1 text-2xl font-bold">
                Custom Domains &amp; Routing
              </h1>
              <p className="mt-1 text-xs text-slate-200/80">
                Connect branded storefront domains, verify DNS TXT ownership, and switch your
                primary host.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddDomain} className="mt-5 flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="shop.yourdomain.com"
              aria-label="Custom domain hostname"
              className="ece-glass-input min-w-[240px] flex-1 rounded-xl border border-white/20 px-4 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none transition hover:border-cyan-300/40 focus:border-teal-300/80"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? "Adding..." : "+ Add Custom Domain"}
            </button>
          </form>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-100"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-100"
            >
              {notice}
            </div>
          )}
        </section>

        {/* 2-Column Grid: Domains List + DNS Instructions */}
        <div className="grid gap-5 lg:grid-cols-12">
          <section className="ece-glass-card rounded-3xl p-6 lg:col-span-7">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Configured Domains ({domains.length})
            </h2>

            <div className="mt-4 space-y-3">
              {domains.map((item) => (
                <div
                  key={item.id}
                  className="ece-glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-mono text-sm font-semibold text-white">
                        {item.domain}
                      </p>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          STATUS_BADGE[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.is_primary && (
                        <span className="rounded-full border border-cyan-300/40 bg-cyan-400/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-cyan-200">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300/75">
                      Type: <span className="uppercase">{item.domain_type}</span> · TXT Host:{" "}
                      <span className="font-mono text-cyan-200/90">{item.txt_record_host}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.status !== "verified" && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleVerify(item.id)}
                        className="rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/25 disabled:opacity-55"
                      >
                        {busyId === item.id ? "Verifying..." : "Verify Domain"}
                      </button>
                    )}

                    {item.status === "verified" && !item.is_primary && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleSetPrimary(item.id)}
                        className="rounded-xl border border-teal-300/40 bg-teal-400/15 px-3 py-1.5 text-xs font-semibold text-teal-100 transition hover:bg-teal-400/25 disabled:opacity-55"
                      >
                        {busyId === item.id ? "Saving..." : "Set Primary"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* DNS Instructions Card */}
          <section className="ece-glass-card rounded-3xl p-6 lg:col-span-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              DNS Setup Instructions
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-200/80">
              Add these records at your DNS provider (Cloudflare, Route53, Namecheap), then click{" "}
              <strong className="text-white">Verify Domain</strong>.
            </p>

            {pendingOrCustom ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="ece-glass-panel rounded-2xl p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    1. CNAME Record (Traffic Routing)
                  </p>
                  <p className="mt-1.5 text-slate-300">
                    Host: <span className="font-mono text-white">{pendingOrCustom.domain}</span>
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-teal-200">
                      Target: {pendingOrCustom.cname_target}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(pendingOrCustom.cname_target)}
                      className="rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] text-white hover:bg-white/20"
                    >
                      {copiedToken === pendingOrCustom.cname_target ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="ece-glass-panel rounded-2xl p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                    2. TXT Record (Ownership Proof)
                  </p>
                  <p className="mt-1.5 break-all text-slate-300">
                    Host:{" "}
                    <span className="font-mono text-white">{pendingOrCustom.txt_record_host}</span>
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] text-emerald-200">
                      {pendingOrCustom.verification_token}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(pendingOrCustom.verification_token)}
                      className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] text-white hover:bg-white/20"
                    >
                      {copiedToken === pendingOrCustom.verification_token ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-300">Add a custom domain to view DNS setup.</p>
            )}
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}
