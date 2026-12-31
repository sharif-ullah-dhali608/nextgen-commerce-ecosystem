"use client";

import { ReactNode, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { emitWaterRipple, WaterGlassBackdrop } from "./WaterGlassBackdrop";

interface AuthShellProps {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: ReactNode;
  modalOpen?: boolean;
  onCloseModal?: () => void;
  onOpenModal?: () => void;
}

export function AuthShell({
  mode,
  title,
  subtitle,
  children,
  modalOpen = false,
  onCloseModal,
  onOpenModal,
}: AuthShellProps) {
  const [nowText, setNowText] = useState<string>("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = now.toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      setNowText(formatted);
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const isLogin = mode === "login";

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <WaterGlassBackdrop />

      <div className="ece-glass-card relative grid w-full max-w-4xl overflow-hidden rounded-3xl lg:grid-cols-12">
        {/* Left Column: Brand & Value Panel */}
        <section className="flex flex-col justify-between border-b border-white/10 p-7 sm:p-9 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="/app-logo.png"
                alt="NextGen Commerce Ecosystem Logo"
                width={44}
                height={44}
                className="h-11 w-11 rounded-xl border border-cyan-300/40 object-cover shadow-lg shadow-cyan-500/20"
                priority
              />
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/35 bg-teal-400/15 px-3 py-1 text-xs font-medium text-teal-100 shadow-sm">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.95)]" />
                NextGen Commerce Ecosystem
              </div>
            </div>

            <h2 className="ece-title-gradient mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Command Global Commerce From One Core
            </h2>

            <p className="mt-3.5 text-sm leading-relaxed text-slate-100/85">
              Unify multi-tenant storefronts, ERP inventory, B2B workflows, and real-time
              operations inside one isolated modular engine.
            </p>

            {/* Compact Social Proof */}
            <div className="mt-8 flex items-center gap-3">
              <div className="flex -space-x-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-gradient-to-br from-emerald-400 to-teal-600 text-xs font-bold text-slate-950">
                  AK
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-gradient-to-br from-cyan-400 to-sky-600 text-xs font-bold text-slate-950">
                  MR
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-gradient-to-br from-indigo-400 to-violet-600 text-xs font-bold text-white">
                  SL
                </span>
              </div>
              <div className="text-xs text-slate-200/90">
                <p className="font-semibold text-white">2,400+ active workspaces</p>
                <p className="text-slate-300/75">PostgreSQL RLS + Tenant Isolation</p>
              </div>
            </div>
          </div>

          {/* Secondary Action Links */}
          <div className="mt-8 flex flex-wrap items-center gap-3 pt-4">
            <Link
              href={isLogin ? "/register" : "/login"}
              onClick={() => emitWaterRipple()}
              className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-teal-300/50 hover:bg-teal-400/20"
            >
              {isLogin ? "Get Started" : "Sign In Instead"}
            </Link>
            {onOpenModal && (
              <button
                type="button"
                onClick={() => {
                  emitWaterRipple();
                  onOpenModal();
                }}
                className="rounded-xl border border-white/15 bg-slate-950/30 px-4 py-2 text-xs font-medium text-cyan-200 transition hover:border-cyan-300/40 hover:bg-cyan-400/10"
              >
                Security &amp; Verification
              </button>
            )}
          </div>
        </section>

        {/* Right Column: Auth Panel */}
        <section className="ece-glass-panel p-8 sm:p-10 lg:col-span-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/30 bg-gradient-to-br from-teal-400/25 via-cyan-400/20 to-indigo-500/25 text-cyan-200 shadow-inner">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
                <p className="text-xs text-slate-300/80">{subtitle}</p>
              </div>
            </div>

            {/* Live Clock / Date Pill */}
            <div
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-cyan-100/90 tabular-nums"
              aria-label="Current date and time"
            >
              {nowText || "Syncing time..."}
            </div>
          </div>

          {children}
        </section>
      </div>

      {/* Optional Dismissible Security / Verification Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 px-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ece-security-modal-title"
        >
          <div className="ece-glass-card w-full max-w-md rounded-2xl p-6 text-slate-100">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-300">
                  Tenant Security &amp; Recovery
                </p>
                <h3 id="ece-security-modal-title" className="mt-1 text-lg font-bold text-white">
                  Workspace Verification &amp; Access
                </h3>
              </div>
              <button
                type="button"
                onClick={onCloseModal}
                className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-300 transition hover:bg-white/15 hover:text-white"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-200/85">
              Every ECE session binds your JWT identity to an active{" "}
              <code className="rounded bg-slate-950/60 px-1.5 py-0.5 text-xs text-cyan-300">
                X-Tenant-ID
              </code>{" "}
              and enforces PostgreSQL Row-Level Security. If you forgot your password, contact your
              workspace Owner or Platform Admin to issue a secure reset link.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  emitWaterRipple();
                  onCloseModal?.();
                }}
                className="rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
