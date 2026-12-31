"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import {
  ApiClientError,
  authApi,
  authStorage,
  Company,
  MeResponse,
  orgApi,
  RoleInfo,
  StaffInvitation,
  teamApi,
  TeamMember,
} from "@/lib/api-client";

export default function TeamPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<StaffInvitation[]>([]);
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<WorkspaceSectionId>("team");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteCompanyId, setInviteCompanyId] = useState("");
  const [inviteRoleCode, setInviteRoleCode] = useState("staff");

  useEffect(() => {
    if (!authStorage.getAccessToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [meRes, membersRes, invRes, rolesRes, compRes] = await Promise.all([
          authApi.me(),
          teamApi.listMembers(),
          teamApi.listInvitations().catch(() => ({ invitations: [] })),
          teamApi.listRoles(),
          orgApi.listCompanies(),
        ]);
        if (!cancelled) {
          setMe(meRes);
          setMembers(membersRes.members);
          setInvitations(invRes.invitations);
          setRoles(rolesRes.roles);
          setCompanies(compRes.companies);
          setInviteCompanyId(compRes.companies[0]?.id || "");
          setError(null);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 401) {
          authStorage.clear();
          router.replace("/login");
          return;
        }
        setError(err instanceof ApiClientError ? err.envelope.message : "Failed to load team.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setNotice(null);
    try {
      const created = await teamApi.createInvitation({
        email: inviteEmail,
        company_id: inviteCompanyId,
        role_code: inviteRoleCode,
      });
      setInvitations((prev) => [created, ...prev]);
      setInviteEmail("");
      setNotice(`Invitation created for ${created.email} (Token: ${created.token}).`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to send invitation.");
    }
  }

  async function handleRoleChange(membershipId: string, roleCode: string) {
    emitWaterRipple();
    setError(null);
    try {
      const updated = await teamApi.updateMember(membershipId, { role_code: roleCode });
      setMembers((prev) => prev.map((m) => (m.id === membershipId ? updated : m)));
      setNotice(`Updated role for ${updated.full_name} to ${updated.role_name}.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to update role.");
    }
  }

  async function handleToggleActive(member: TeamMember) {
    emitWaterRipple();
    setError(null);
    try {
      const updated = await teamApi.updateMember(member.id, { is_active: !member.is_active });
      setMembers((prev) => prev.map((m) => (m.id === member.id ? updated : m)));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to update member.");
    }
  }

  async function handleRevoke(invitationId: string) {
    emitWaterRipple();
    setError(null);
    try {
      const updated = await teamApi.revokeInvitation(invitationId);
      setInvitations((prev) => prev.map((i) => (i.id === invitationId ? updated : i)));
      setNotice(`Revoked invitation for ${updated.email}.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to revoke invitation.");
    }
  }

  const activeMembership =
    me?.memberships.find((m) => m.tenant_id === me.active_tenant_id) ?? me?.memberships[0];

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading team &amp; roles...</div>
      </main>
    );
  }

  return (
    <WorkspaceShell
      user={me?.user ?? null}
      activeTenantId={me?.active_tenant_id ?? null}
      activeMembership={activeMembership}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onLogout={() => {
        authStorage.clear();
        router.replace("/login");
      }}
    >
      <div className="space-y-5">
        <section className="ece-glass-card rounded-3xl p-6">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-300">
            RBAC &amp; Staff · Phase 2B
          </p>
          <h1 className="ece-title-gradient mt-1 text-2xl font-bold">
            Team Members &amp; Invitations
          </h1>

          <form onSubmit={handleInvite} className="mt-5 grid gap-3 sm:grid-cols-4">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="staff@company.com"
              className="ece-glass-input rounded-xl border border-white/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none sm:col-span-2"
            />
            <select
              value={inviteCompanyId}
              onChange={(e) => setInviteCompanyId(e.target.value)}
              required
              className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900">
                  {c.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={inviteRoleCode}
                onChange={(e) => setInviteRoleCode(e.target.value)}
                className="ece-glass-input flex-1 rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.code} className="bg-slate-900">
                    {r.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950"
              >
                Invite
              </button>
            </div>
          </form>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-100">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-100">
              {notice}
            </div>
          )}
        </section>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Members */}
          <section className="ece-glass-card rounded-3xl p-6 lg:col-span-7">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Members ({members.length})
            </h2>
            <div className="mt-4 space-y-3">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="ece-glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {m.full_name} <span className="text-slate-400">({m.email})</span>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-300/80">
                      Company: <span className="text-cyan-200">{m.company_name}</span> · Status:{" "}
                      <span className={m.is_active ? "text-emerald-300" : "text-rose-300"}>
                        {m.is_active ? "ACTIVE" : "DISABLED"}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${m.full_name}`}
                      value={m.role_code}
                      onChange={(e) => handleRoleChange(m.id, e.target.value)}
                      className="rounded-xl border border-white/20 bg-slate-950/60 px-2.5 py-1.5 text-xs text-white outline-none"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.code} className="bg-slate-900">
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(m)}
                      className="rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] text-white hover:bg-white/20"
                    >
                      {m.is_active ? "Disable" : "Enable"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Invitations */}
          <section className="ece-glass-card rounded-3xl p-6 lg:col-span-5">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Invitations ({invitations.length})
            </h2>
            <div className="mt-4 space-y-3">
              {invitations.map((inv) => (
                <div key={inv.id} className="ece-glass-panel rounded-2xl p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-white">{inv.email}</p>
                    <span className="rounded-full border border-cyan-300/35 bg-cyan-400/15 px-2 py-0.5 text-[10px] uppercase text-cyan-200">
                      {inv.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300/80">
                    {inv.company_name} · Role: {inv.role_name}
                  </p>
                  {inv.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(inv.id)}
                      className="mt-2 rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] text-rose-200 hover:bg-rose-500/25"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}
