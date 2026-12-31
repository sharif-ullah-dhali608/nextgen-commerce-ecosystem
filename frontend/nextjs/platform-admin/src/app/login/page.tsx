"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/WaterGlassBackdrop";
import { ApiClientError, platformApi, platformAuthStorage } from "@/lib/api-client";

export default function PlatformLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setLoading(true);
    try {
      const res = await platformApi.login({ email, password });
      platformAuthStorage.setToken(res.access);
      router.push("/");
    } catch (err) {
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
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <WaterGlassBackdrop />
      <div className="ece-glass-card w-full max-w-md rounded-3xl p-8">
        <div className="flex items-center gap-3">
          <Image
            src="/app-logo.png"
            alt="NextGen ECE"
            width={44}
            height={44}
            className="h-11 w-11 rounded-xl border border-amber-300/40 object-cover"
            priority
          />
          <div>
            <span className="inline-block rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              Platform Admin
            </span>
            <h1 className="ece-title-gradient mt-1 text-xl font-bold">Superuser Console</h1>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="pa-email" className="mb-1.5 block text-xs font-medium text-slate-200">
              Superuser Email
            </label>
            <input
              id="pa-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="superadmin@ece.platform"
              className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none"
            />
          </div>

          <div>
            <label htmlFor="pa-password" className="mb-1.5 block text-xs font-medium text-slate-200">
              Password
            </label>
            <input
              id="pa-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-teal-400 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
          >
            {loading ? "Authenticating..." : "Sign In to Platform Console"}
          </button>
        </form>
      </div>
    </main>
  );
}
