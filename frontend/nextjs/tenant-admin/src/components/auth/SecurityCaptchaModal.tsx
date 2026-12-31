"use client";

import { FormEvent, useCallback, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { emitWaterRipple } from "./WaterGlassBackdrop";

interface SecurityCaptchaModalProps {
  open: boolean;
  loading?: boolean;
  submitLabel?: string;
  onClose: () => void;
  onVerified: () => void | Promise<void>;
}

function generateCode(length = 5): string {
  const digits = "0123456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += digits[Math.floor(Math.random() * digits.length)];
  }
  return out;
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
      />
    </svg>
  );
}

export function SecurityCaptchaModal(props: SecurityCaptchaModalProps) {
  if (!props.open || typeof document === "undefined") return null;
  return createPortal(<SecurityCaptchaModalContent {...props} />, document.body);
}

function SecurityCaptchaModalContent({
  loading = false,
  submitLabel = "Access Dashboard",
  onClose,
  onVerified,
}: SecurityCaptchaModalProps) {
  const [code, setCode] = useState<string>(() => generateCode(5));
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const isBusy = loading || checking;

  const refreshCode = useCallback(() => {
    emitWaterRipple();
    setCode(generateCode(5));
    setInput("");
    setError(null);
  }, []);

  const charTransforms = useMemo(
    () =>
      code.split("").map((ch, idx) => ({
        ch,
        x: 34 + idx * 28,
        y: 35 + ((idx % 2 === 0 ? -1 : 1) * (2 + (Number(ch) % 4))),
        rotate: ((Number(ch) + idx * 3) % 18) - 9,
      })),
    [code]
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (input.trim() !== code) {
      setError("Verification code does not match. Please try again.");
      emitWaterRipple();
      return;
    }
    setError(null);
    setChecking(true);
    emitWaterRipple();
    try {
      await new Promise((resolve) => setTimeout(resolve, 450));
      await onVerified();
    } finally {
      setChecking(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ece-captcha-title"
    >
      <div className="ece-glass-card relative w-full max-w-sm overflow-hidden rounded-3xl p-7 text-center text-slate-100 shadow-[0_32px_70px_-15px_rgba(2,20,38,0.75)]">
        {/* Specular liquid glass highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-cyan-300/20 blur-2xl"
        />

        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close security check"
          className="absolute right-4 top-4 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 text-xs text-slate-100 backdrop-blur-md transition hover:bg-white/20 disabled:opacity-50"
        >
          ✕
        </button>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-200/40 bg-gradient-to-br from-emerald-400/25 via-teal-300/20 to-cyan-400/25 text-cyan-100 shadow-inner">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z"
            />
          </svg>
        </div>

        <h3 id="ece-captcha-title" className="ece-title-gradient mt-4 text-xl font-bold">
          Security Check
        </h3>
        <p className="mt-1 text-xs text-cyan-50/80">
          Please match the captcha code below.
        </p>

        {/* Translucent Captcha Box + Refresh */}
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <div className="overflow-hidden rounded-2xl border border-white/30 bg-white/80 shadow-inner backdrop-blur-md">
            <svg width="184" height="54" viewBox="0 0 184 54" aria-label="Security captcha image">
              <defs>
                <linearGradient id="ece-cap-bg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ecfeff" />
                  <stop offset="100%" stopColor="#e0f2fe" />
                </linearGradient>
              </defs>
              <rect width="184" height="54" fill="url(#ece-cap-bg)" />
              <path d="M0 14 Q 46 32, 92 16 T 184 22" stroke="#64748b" strokeWidth="1.2" fill="none" />
              <path d="M0 38 Q 62 18, 120 38 T 184 28" stroke="#475569" strokeWidth="1" fill="none" />
              <line x1="12" y1="44" x2="172" y2="10" stroke="#94a3b8" strokeWidth="1" />
              {charTransforms.map((item, idx) => (
                <text
                  key={`${item.ch}-${idx}`}
                  x={item.x}
                  y={item.y}
                  fill="#0f766e"
                  fontSize="24"
                  fontWeight="800"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  transform={`rotate(${item.rotate} ${item.x} ${item.y})`}
                >
                  {item.ch}
                </text>
              ))}
            </svg>
          </div>

          <button
            type="button"
            onClick={refreshCode}
            disabled={isBusy}
            aria-label="Refresh captcha code"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-base text-cyan-100 backdrop-blur-md transition hover:border-teal-300/60 hover:bg-teal-400/20 disabled:opacity-50"
          >
            ↻
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="rounded-2xl border border-white/20 bg-white/[0.07] px-3 py-2 backdrop-blur-md focus-within:border-teal-300/75 focus-within:bg-white/[0.12]">
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/\D/g, "").slice(0, 5))}
              placeholder="•••••"
              aria-label="Enter 5-digit captcha code"
              className="w-full bg-transparent text-center font-mono text-2xl tracking-[0.55em] text-white placeholder:text-cyan-100/45 outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isBusy || input.length < 5}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy ? (
              <>
                <Spinner />
                <span>Checking...</span>
              </>
            ) : (
              <span>{submitLabel} ✓</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
