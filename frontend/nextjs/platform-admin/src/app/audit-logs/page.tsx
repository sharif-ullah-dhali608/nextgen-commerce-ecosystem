"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PlatformShell } from "@/components/PlatformShell";
import {
  ApiClientError,
  PlatformAuditEvent,
  platformApi,
  platformAuthStorage,
} from "@/lib/api-client";

export default function PlatformAuditLogsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<PlatformAuditEvent[]>([]);
  const [actionFilter, setActionFilter] = useState("");

  useEffect(() => {
    if (!platformAuthStorage.getToken()) {
      router.replace("/login");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await platformApi.listAuditEvents({ action: actionFilter });
        if (!cancelled) setEvents(res.audit_events);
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
  }, [router, actionFilter]);

  return (
    <PlatformShell>
      <section className="ece-glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="ece-title-gradient text-xl font-bold">Platform Audit Trail</h1>
          <input
            type="search"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g. platform.tenant_status_changed)"
            className="ece-glass-input w-72 rounded-xl border border-white/20 px-3 py-1.5 text-xs text-white placeholder:text-cyan-100/45 outline-none"
          />
        </div>

        <div className="mt-4 space-y-2.5">
          {events.map((ev) => (
            <div key={ev.id} className="ece-glass-panel rounded-2xl p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-teal-200">{ev.action}</span>
                <span className="text-[11px] text-slate-400">
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-300">
                Tenant: {ev.tenant_name || ev.tenant_id || "Global"} · Resource:{" "}
                {ev.resource_type}:{ev.resource_id}
              </p>
            </div>
          ))}
        </div>
      </section>
    </PlatformShell>
  );
}
