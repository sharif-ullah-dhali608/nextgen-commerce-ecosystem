"use client";

import { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { platformAuthStorage } from "@/lib/api-client";
import { emitWaterRipple, WaterGlassBackdrop } from "./WaterGlassBackdrop";

const NAV_ITEMS = [
  { href: "/", label: "Overview & Tenants" },
  { href: "/domains", label: "Global Domains" },
  { href: "/audit-logs", label: "Platform Audit Logs" },
];

export function PlatformShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  function handleLogout() {
    emitWaterRipple();
    platformAuthStorage.clear();
    router.replace("/login");
  }

  return (
    <div className="relative flex h-screen w-screen overflow-hidden text-slate-100">
      <WaterGlassBackdrop />

      {/* Sidebar */}
      <aside className="ece-glass-card flex h-screen w-64 shrink-0 flex-col justify-between border-y-0 border-l-0 p-4">
        <div>
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
            <Image
              src="/app-logo.png"
              alt="NextGen ECE"
              width={36}
              height={36}
              className="h-9 w-9 rounded-xl border border-amber-300/40 object-cover"
              priority
            />
            <div>
              <p className="text-sm font-bold text-white">NextGen ECE</p>
              <span className="inline-block rounded-full border border-amber-300/40 bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                Platform Admin
              </span>
            </div>
          </div>

          <nav className="mt-5 space-y-1.5" aria-label="Platform Admin Navigation">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => emitWaterRipple()}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "border border-amber-300/45 bg-gradient-to-r from-amber-400/20 via-teal-400/15 to-cyan-400/20 text-white"
                      : "border border-transparent text-slate-200/80 hover:border-white/10 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="ece-glass-panel rounded-2xl p-3 text-[11px] text-slate-300/80">
          <p className="font-semibold text-amber-200">Control Plane</p>
          <p className="mt-0.5">Metadata-only · No tenant PII</p>
        </div>
      </aside>

      {/* Right Column */}
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="ece-glass-card flex h-16 shrink-0 items-center justify-between border-x-0 border-t-0 px-6">
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
              Platform Admin · Superuser
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-rose-300/50 hover:bg-rose-500/20"
          >
            Sign Out
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
