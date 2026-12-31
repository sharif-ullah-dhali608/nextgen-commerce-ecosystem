"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import {
  ApiClientError,
  authApi,
  authStorage,
  MeResponse,
  RoleInfo,
  teamApi,
} from "@/lib/api-client";

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function EmployeeRoleSetupPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<WorkspaceSectionId>("employee-roles");

  const [groupName, setGroupName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const autoSlug = useMemo(() => toSlug(groupName), [groupName]);

  useEffect(() => {
    if (!authStorage.getAccessToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [meRes, rolesRes] = await Promise.all([authApi.me(), teamApi.listRoles()]);
        if (!cancelled) {
          setMe(meRes);
          setRoles(rolesRes.roles);
          setError(null);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 401) {
          authStorage.clear();
          router.replace("/login");
          return;
        }
        setError(err instanceof ApiClientError ? err.envelope.message : "Failed to load roles.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSaveGroup(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const created = await teamApi.createRole({
        name: groupName.trim(),
        code: autoSlug,
      });
      setRoles((prev) => [...prev, created]);
      setGroupName("");
      setNotice(`Role "${created.name}" (${created.code}) created.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to create role.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRole(role: RoleInfo) {
    emitWaterRipple();
    setError(null);
    setNotice(null);
    try {
      await teamApi.deleteRole(role.id);
      setRoles((prev) => prev.filter((r) => r.id !== role.id));
      setNotice(`Deleted role "${role.name}".`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Unable to delete role.");
    }
  }

  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) => r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)
    );
  }, [roles, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRoles = filteredRoles.slice((safePage - 1) * pageSize, safePage * pageSize);

  const activeMembership =
    me?.memberships.find((m) => m.tenant_id === me.active_tenant_id) ?? me?.memberships[0];

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center text-sm text-cyan-100">
        <WaterGlassBackdrop />
        <div className="ece-glass-card rounded-2xl px-6 py-4">Loading employee role setup...</div>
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
        <div>
          <h1 className="ece-title-gradient text-2xl font-bold">User Group Management</h1>
          <p className="mt-1 text-xs text-slate-200/80">
            Create and manage access roles for your system users
          </p>
        </div>

        {/* Add New Usergroup Card */}
        <section className="ece-glass-card rounded-3xl p-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
            + Add New Usergroup
          </h2>

          <form onSubmit={handleSaveGroup} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="role-group-name"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-300"
                >
                  Group Name
                </label>
                <input
                  id="role-group-name"
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g., Senior Salesman"
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white placeholder:text-cyan-100/45 outline-none focus:border-teal-300/80"
                />
              </div>

              <div>
                <label
                  htmlFor="role-slug"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-300"
                >
                  Slug (Auto-Generated)
                </label>
                <input
                  id="role-slug"
                  type="text"
                  readOnly
                  value={autoSlug}
                  placeholder="senior-salesman"
                  className="ece-glass-input w-full rounded-xl border border-white/15 bg-slate-950/35 px-3.5 py-2.5 font-mono text-sm text-cyan-200 placeholder:text-cyan-100/35 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 px-5 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:brightness-110 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Group"}
              </button>
              <button
                type="button"
                onClick={() => {
                  emitWaterRipple();
                  setGroupName("");
                  setError(null);
                  setNotice(null);
                }}
                className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/20"
              >
                Reset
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

        {/* User Group List Card */}
        <section className="ece-glass-card rounded-3xl p-6">
          <h2 className="text-base font-bold text-white">User Group List</h2>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-200">
              <span>Show</span>
              <select
                aria-label="Entries per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-white/20 bg-slate-950/60 px-2 py-1 text-xs text-white outline-none"
              >
                <option value={10} className="bg-slate-900">10</option>
                <option value={25} className="bg-slate-900">25</option>
                <option value={50} className="bg-slate-900">50</option>
              </select>
              <span>entries</span>
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search groups..."
              aria-label="Search groups"
              className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2 text-xs text-white placeholder:text-cyan-100/45 outline-none sm:w-64"
            />
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.04] text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Group Name</th>
                  <th className="px-4 py-3">Total Users</th>
                  <th className="px-4 py-3">Edit Permission</th>
                  <th className="px-4 py-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {pagedRoles.map((role, idx) => (
                  <tr key={role.id} className="transition hover:bg-white/[0.04]">
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {(safePage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{role.name}</p>
                      <p className="font-mono text-[10px] text-cyan-200/70">{role.code}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-indigo-300/35 bg-indigo-400/20 px-2 text-[11px] font-semibold text-indigo-100">
                        {role.total_users ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          emitWaterRipple();
                          router.push("/workspace/team");
                        }}
                        className="rounded-lg border border-cyan-300/35 bg-cyan-400/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 transition hover:bg-cyan-400/25"
                      >
                        Manage Access
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRole(role)}
                        disabled={role.code === "owner" || role.code === "admin"}
                        className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <p>
              Showing {filteredRoles.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to{" "}
              {Math.min(safePage * pageSize, filteredRoles.length)} of {filteredRoles.length} entries
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 px-3 py-1 font-semibold text-slate-950">
                {safePage}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}
