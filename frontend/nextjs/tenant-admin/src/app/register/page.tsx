"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { SecurityCaptchaModal } from "@/components/auth/SecurityCaptchaModal";
import { emitWaterRipple } from "@/components/auth/WaterGlassBackdrop";
import { ApiClientError, authApi, authStorage } from "@/lib/api-client";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [countryCode, setCountryCode] = useState("US");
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

  async function executeRegister() {
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.register({
        full_name: fullName,
        email,
        password,
        tenant_name: tenantName,
        company_name: companyName || undefined,
        country_code: countryCode,
      });
      const defaultTenantId = res.memberships[0]?.tenant_id ?? null;
      authStorage.setSession(res.access, res.refresh, defaultTenantId);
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
      mode="register"
      title="Create your workspace"
      subtitle="Provisions your user, tenant, company, and subdomain atomically."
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

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-full-name" className="mb-1.5 block text-xs font-medium text-slate-200">
              Full Name
            </label>
            <input
              id="reg-full-name"
              type="text"
              required
              autoComplete="off"
              value={fullName}
              onFocus={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                emitWaterRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
              }}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Jane Doe"
              className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none transition hover:border-cyan-300/40 focus:border-teal-300/80"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-xs font-medium text-slate-200">
              Work Email
            </label>
            <input
              id="reg-email"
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
        </div>

        <div>
          <label htmlFor="reg-password" className="mb-1.5 block text-xs font-medium text-slate-200">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onFocus={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              emitWaterRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
            }}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none transition hover:border-cyan-300/40 focus:border-teal-300/80"
          />
        </div>

        <div className="grid grid-cols-3 gap-3.5">
          <div className="col-span-2">
            <label htmlFor="reg-tenant" className="mb-1.5 block text-xs font-medium text-slate-200">
              Tenant / Workspace Name
            </label>
            <input
              id="reg-tenant"
              type="text"
              required
              value={tenantName}
              onFocus={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                emitWaterRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
              }}
              onChange={(e) => setTenantName(e.target.value)}
              placeholder="Acme Commerce"
              className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none transition hover:border-cyan-300/40 focus:border-teal-300/80"
            />
          </div>

          <div>
            <label htmlFor="reg-country" className="mb-1.5 block text-xs font-medium text-slate-200">
              Country
            </label>
            <input
              id="reg-country"
              type="text"
              required
              maxLength={2}
              value={countryCode}
              onFocus={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                emitWaterRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
              }}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
              placeholder="US"
              className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm uppercase text-white placeholder:text-cyan-100/45 outline-none transition hover:border-cyan-300/40 focus:border-teal-300/80"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-company" className="mb-1.5 block text-xs font-medium text-slate-200">
            Default Company Name <span className="text-slate-300/75">(optional)</span>
          </label>
          <input
            id="reg-company"
            type="text"
            value={companyName}
            onFocus={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              emitWaterRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
            }}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Defaults to Tenant Name"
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
            RLS &amp; Isolation?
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
            "Provisioning workspace..."
          ) : (
            "Verify & Create Workspace →"
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-300/85">
        Already have an account?{" "}
        <Link
          href="/login"
          onClick={() => emitWaterRipple()}
          className="font-semibold text-teal-300 transition hover:text-teal-200"
        >
          Sign in
        </Link>
      </p>

      <SecurityCaptchaModal
        open={captchaOpen}
        loading={loading}
        submitLabel="Create & Access Workspace"
        onClose={() => setCaptchaOpen(false)}
        onVerified={executeRegister}
      />
    </AuthShell>
  );
}
