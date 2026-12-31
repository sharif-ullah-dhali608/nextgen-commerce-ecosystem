"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PlatformShell } from "@/components/PlatformShell";
import { emitWaterRipple } from "@/components/WaterGlassBackdrop";
import {
  ApiClientError,
  platformApi,
  platformAuthStorage,
  PlatformDomain,
} from "@/lib/api-client";

export default function PlatformDomainsPage() {
  const router = useRouter();
  const [domains, setDomains] = useState<PlatformDomain[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!platformAuthStorage.getToken()) {
      router.replace("/login");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await platformApi.listDomains();
        if (!cancelled) setDomains(res.domains);
      } catch (err) {
        if (!cancelled && err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
          platformAuthStorage.clear();
          router.replace("/login");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleRecheck(id: string) {
    emitWaterRipple();
    setBusyId(id);
    setNotice(null);
    try {
      const res = await platformApi.recheckDomain(id);
      setDomains((prev) =>
        prev.map((d) => (d.id === id ? { ...d, status: res.status as PlatformDomain["status"] } : d))
      );
      setNotice(`Rechecked ${res.domain}: ${res.status} (${res.reason})`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PlatformShell>
      <section className="ece-glass-card rounded-3xl p-6">
        <h1 className="ece-title-gradient text-xl font-bold">Global Domain Monitor</h1>
        {notice && (
          <div className="mt-3 rounded-xl border border-cyan-300/35 bg-cyan-400/15 px-4 py-2 text-xs text-cyan-100">
            {notice}
          </div>
        )}
        <div className="mt-4 space-y-3">
          {domains.map((d) => (
            <div key={d.id} className="ece-glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-xs">
              <div>
                <p className="font-mono text-sm font-semibold text-white">{d.domain}</p>
                <p className="mt-0.5 text-slate-300/80">
                  Tenant: {d.tenant_name} ({d.tenant_slug}) · Status:{" "}
                  <span className="uppercase text-cyan-200">{d.status}</span>
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === d.id}
                onClick={() => handleRecheck(d.id)}
                className="rounded-xl border border-teal-300/40 bg-teal-400/15 px-3 py-1.5 font-semibold text-teal-100 hover:bg-teal-400/25 disabled:opacity-50"
              >
                {busyId === d.id ? "Checking..." : "Recheck DNS"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </PlatformShell>
  );
}
