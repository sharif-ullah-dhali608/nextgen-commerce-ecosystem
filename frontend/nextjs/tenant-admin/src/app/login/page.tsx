"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { SecurityCaptchaModal } from "@/components/auth/SecurityCaptchaModal";
import { emitWaterRipple } from "@/components/auth/WaterGlassBackdrop";
import { ApiClientError, authApi, authStorage } from "@/lib/api-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [preparingCaptcha, setPreparingCaptcha] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [captchaOpen, setCaptchaOpen] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setPreparingCaptcha(true);
    await new Promise((resolve) => setTimeout(resolve, 450));
    setPreparingCaptcha(false);
    setCaptchaOpen(true);
  }

  async function executeLogin() {
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.login({ email, password });
      const firstTenantId = res.memberships[0]?.tenant_id ?? null;
      authStorage.setSession(res.access, res.refresh, firstTenantId);
      setCaptchaOpen(false);
      router.push("/workspace");
    } catch (err) {
      setCaptchaOpen(false);
      if (err instanceof ApiClientError) {
        setError(`${err.envelope.message} (${err.envelope.code})`);
      } else {
        setError("Unable to reach the backend API.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode="login"
      title="Welcome Back"
      subtitle="Sign in to access your multi-tenant commerce & ERP workspace."
      modalOpen={securityModalOpen}
      onOpenModal={() => setSecurityModalOpen(true)}
      onCloseModal={() => setSecurityModalOpen(false)}
    >
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200 backdrop-blur-md"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-slate-200">
            Work Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onFocus={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              emitWaterRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
            }}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jane@acme.com"
            className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none transition hover:border-cyan-300/40 focus:border-teal-300/80"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-slate-200">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onFocus={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              emitWaterRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
            }}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none transition hover:border-cyan-300/40 focus:border-teal-300/80"
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-slate-950/70 accent-teal-400"
            />
            Remember me
          </label>

          <button
            type="button"
            onClick={() => {
              emitWaterRipple();
              setSecurityModalOpen(true);
            }}
            className="font-medium text-cyan-300 transition hover:text-cyan-200"
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          disabled={loading || preparingCaptcha}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {preparingCaptcha ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
              </svg>
              <span>Please wait...</span>
            </>
          ) : loading ? (
            "Signing in..."
          ) : (
            "Verify & Login →"
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-300/85">
        New to ECE?{" "}
        <Link
          href="/register"
          onClick={() => emitWaterRipple()}
          className="font-semibold text-teal-300 transition hover:text-teal-200"
        >
          Sign up
        </Link>
      </p>

      <SecurityCaptchaModal
        open={captchaOpen}
        loading={loading}
        submitLabel="Access Dashboard"
        onClose={() => setCaptchaOpen(false)}
        onVerified={executeLogin}
      />
    </AuthShell>
  );
}
