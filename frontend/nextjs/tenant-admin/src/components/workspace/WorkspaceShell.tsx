"use client";

import { ReactNode, useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { authStorage, Branch, Company, Membership, orgApi, UserProfile } from "@/lib/api-client";

export type WorkspaceSectionId =
  | "overview"
  | "tenants"
  | "organization"
  | "team"
  | "employee-roles"
  | "domains"
  | "currencies"
  | "add-currency"
  | "tax-rates"
  | "add-tax-rate"
  | "security"
  | "pos"
  | "sell"
  | "giftcard"
  | "installment"
  | "categories"
  | "add-category"
  | "sub-categories"
  | "sub-sub-categories"
  | "brands"
  | "add-brand"
  | "units"
  | "add-unit"
  | "boxes"
  | "add-box"
  | "products"
  | "add-product"
  | "barcodes"
  | "stock-alert"
  | "quotations"
  | "purchases"
  | "purchase-list"
  | "purchase-due"
  | "purchase-returns"
  | "purchase-logs"
  | "transfer"
  | "customers"
  | "suppliers"
  | "payment-methods"
  | "openapi-docs";

interface NavChild {
  id: WorkspaceSectionId;
  label: string;
  children?: NavChild[];
}

interface NavGroup {
  id: string;
  label: string;
  shortIcon: string;
  items: NavChild[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "dashboards",
    label: "Dashboards",
    shortIcon: "◈",
    items: [
      { id: "overview", label: "Workspace Overview" },
      { id: "tenants", label: "Tenants & Companies" },
      { id: "organization", label: "Organization & Branches" },
    ],
  },
  {
    id: "user-management",
    label: "User Management",
    shortIcon: "♟",
    items: [
      { id: "team", label: "Employees" },
      { id: "employee-roles", label: "Employee Role Setup" },
    ],
  },
  {
    id: "pos-group",
    label: "Point of Sale",
    shortIcon: "⊞",
    items: [{ id: "pos", label: "POS Terminal" }],
  },
  {
    id: "sales-group",
    label: "Sales & Commerce",
    shortIcon: "⇄",
    items: [
      { id: "sell", label: "Sell" },
      { id: "giftcard", label: "Giftcard" },
      { id: "installment", label: "Installment" },
      { id: "quotations", label: "Quotations" },
    ],
  },
  {
    id: "products-group",
    label: "Product Management",
    shortIcon: "◫",
    items: [
      {
        id: "products",
        label: "Products",
        children: [
          { id: "add-product", label: "Add Product" },
          { id: "products", label: "Product List" },
          { id: "stock-alert", label: "Stock Alert" },
          { id: "barcodes", label: "Barcode Print" },
        ],
      },
      {
        id: "categories",
        label: "Categories",
        children: [
          { id: "add-category", label: "Add Category" },
          { id: "categories", label: "Category List" },
          { id: "sub-categories", label: "Sub Categories" },
          { id: "sub-sub-categories", label: "Sub Sub Categories" },
        ],
      },
      {
        id: "units",
        label: "Units",
        children: [
          { id: "add-unit", label: "Add Unit" },
          { id: "units", label: "Unit List" },
        ],
      },
      {
        id: "brands",
        label: "Brands",
        children: [
          { id: "add-brand", label: "Add Brand" },
          { id: "brands", label: "Brand List" },
        ],
      },
      {
        id: "boxes",
        label: "Storage Boxes / Racks",
        children: [
          { id: "add-box", label: "Add Box / Rack" },
          { id: "boxes", label: "Box / Rack List" },
        ],
      },
    ],
  },
  {
    id: "purchases-group",
    label: "Purchases",
    shortIcon: "⛟",
    items: [
      { id: "purchases", label: "Add Purchase" },
      { id: "purchase-list", label: "Purchase List" },
      { id: "purchase-due", label: "Due Invoice" },
      { id: "purchase-returns", label: "Return List" },
      { id: "purchase-logs", label: "Purchase Logs" },
    ],
  },
  {
    id: "transfer-group",
    label: "Transfer",
    shortIcon: "⇆",
    items: [{ id: "transfer", label: "Stock Transfer" }],
  },
  {
    id: "contacts-group",
    label: "Partners & Billing",
    shortIcon: "◎",
    items: [
      { id: "customers", label: "Customers" },
      { id: "suppliers", label: "Suppliers" },
      { id: "payment-methods", label: "Payment Methods" },
    ],
  },
  {
    id: "settings-group",
    label: "Settings",
    shortIcon: "⚙",
    items: [
      { id: "domains", label: "Custom Domains" },
      {
        id: "currencies",
        label: "Currencies",
        children: [
          { id: "add-currency", label: "Add Currency" },
          { id: "currencies", label: "Currency List" },
        ],
      },
      {
        id: "tax-rates",
        label: "Tax Rates",
        children: [
          { id: "add-tax-rate", label: "Add Tax Rate" },
          { id: "tax-rates", label: "Tax Rate List" },
        ],
      },
      { id: "security", label: "Security & RLS" },
    ],
  },
  {
    id: "openapi-group",
    label: "OpenAPI Docs",
    shortIcon: "↗",
    items: [{ id: "openapi-docs", label: "Swagger UI" }],
  },
];

interface WorkspaceShellProps {
  user: UserProfile | null;
  activeTenantId: string | null;
  activeMembership?: Membership;
  activeSection: WorkspaceSectionId;
  onSelectSection: (section: WorkspaceSectionId) => void;
  onLogout: () => void;
  children: ReactNode;
}

export function WorkspaceShell({
  user,
  activeTenantId,
  activeMembership,
  activeSection,
  onSelectSection,
  onLogout,
  children,
}: WorkspaceShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    const matched = NAV_GROUPS.find((g) =>
      g.items.some(
        (i) => i.id === activeSection || i.children?.some((c) => c.id === activeSection)
      )
    );
    if (matched) {
      initial[matched.id] = true;
      const matchedItem = matched.items.find(
        (i) => i.id === activeSection || i.children?.some((c) => c.id === activeSection)
      );
      if (matchedItem?.children) {
        initial[`${matched.id}:${matchedItem.label}`] = true;
      }
    } else {
      initial.dashboards = true;
    }
    return initial;
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [nowText, setNowText] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    () => authStorage.getActiveCompanyId() || activeMembership?.company_id || ""
  );
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    () => authStorage.getActiveBranchId() || ""
  );

  useEffect(() => {
    if (!activeTenantId) return;
    let cancelled = false;
    (async () => {
      try {
        const [compRes, branchRes] = await Promise.all([
          orgApi.listCompanies(),
          orgApi.listBranches(),
        ]);
        if (!cancelled) {
          setCompanies(compRes.companies);
          setBranches(branchRes.branches);
        }
      } catch {
        // Non-blocking context switcher load
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTenantId]);

  useEffect(() => {
    const tick = () => {
      setNowText(
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const toggleGroup = (groupId: string) => {
    emitWaterRipple();
    if (collapsed) {
      setCollapsed(false);
      setOpenGroups({ [groupId]: true });
      return;
    }
    setOpenGroups((prev) => ({ [groupId]: !prev[groupId] }));
  };

  const handleSelectItem = (section: WorkspaceSectionId) => {
    emitWaterRipple();
    setMobileOpen(false);
    if (section === "openapi-docs") {
      window.open("http://localhost:8000/api/v1/docs/", "_blank", "noopener,noreferrer");
      return;
    }
    const routeMap: Partial<Record<WorkspaceSectionId, string>> = {
      domains: "/workspace/settings/domains",
      currencies: "/workspace/settings/currencies",
      "add-currency": "/workspace/settings/currencies/add",
      "tax-rates": "/workspace/settings/tax-rates",
      "add-tax-rate": "/workspace/settings/tax-rates/add",
      organization: "/workspace/organization",
      team: "/workspace/team",
      "employee-roles": "/workspace/users/roles",
      categories: "/workspace/catalog/categories",
      "add-category": "/workspace/catalog/categories/add",
      "sub-categories": "/workspace/catalog/categories/sub",
      "sub-sub-categories": "/workspace/catalog/categories/sub-sub",
      brands: "/workspace/catalog/brands",
      "add-brand": "/workspace/catalog/brands/add",
      units: "/workspace/catalog/units",
      "add-unit": "/workspace/catalog/units/add",
      boxes: "/workspace/catalog/boxes",
      "add-box": "/workspace/catalog/boxes/add",
      products: "/workspace/catalog/products",
      "add-product": "/workspace/catalog/products/add",
      barcodes: "/workspace/catalog/barcodes",
      "stock-alert": "/workspace/catalog/stock-alert",
      purchases: "/workspace/purchases/add",
      "purchase-list": "/workspace/purchases",
      "purchase-due": "/workspace/purchases/due",
      "purchase-returns": "/workspace/purchases/returns",
      "purchase-logs": "/workspace/purchases/logs",
    };
    const targetRoute = routeMap[section];
    if (targetRoute) {
      if (pathname !== targetRoute) {
        router.push(targetRoute);
      }
      onSelectSection(section);
      return;
    }
    if (pathname !== "/workspace") {
      router.push("/workspace");
    }
    onSelectSection(section);
  };

  const filteredGroups = searchQuery.trim()
    ? NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
        ),
      })).filter((g) => g.items.length > 0)
    : NAV_GROUPS;

  return (
    <div className="relative flex h-screen w-screen overflow-hidden text-slate-100">
      <WaterGlassBackdrop />

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/65 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Fixed Full-Height Glass Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={`ece-glass-card fixed inset-y-0 left-0 z-40 flex h-screen shrink-0 flex-col border-y-0 border-l-0 transition-all duration-300 lg:static ${
          collapsed ? "w-64 lg:w-20" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Ambient liquid shimmer behind sidebar */}
        <div
          aria-hidden="true"
          className="ece-caustic-layer pointer-events-none absolute inset-0 -z-10 opacity-25"
          style={{
            background:
              "radial-gradient(circle at 20% 15%, rgba(45, 212, 191, 0.28), transparent 55%), radial-gradient(circle at 80% 85%, rgba(99, 102, 241, 0.25), transparent 55%)",
          }}
        />

        {/* Top Brand Header (fixed height, never scrolls away) */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <Image
              src="/app-logo.png"
              alt="NextGen Commerce Ecosystem"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-xl border border-cyan-300/40 object-cover shadow-md"
              priority
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-white">NextGen ECE</p>
                <p className="truncate text-[10px] text-cyan-200/80">Modular SaaS Core</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              emitWaterRipple();
              setCollapsed((c) => !c);
            }}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs text-cyan-200 transition hover:border-teal-300/50 hover:bg-teal-400/20 lg:inline-flex"
          >
            {collapsed ? "»" : "«"}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs text-slate-200 lg:hidden"
          >
            ✕
          </button>
        </div>

        {/* Middle Scrollable Nav List */}
        <div className="flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
          {filteredGroups.map((group) => {
            const isOpen = searchQuery.trim() ? true : !!openGroups[group.id];
            const hasActiveChild = group.items.some(
              (i) => i.id === activeSection || i.children?.some((c) => c.id === activeSection)
            );
            const panelId = `nav-group-${group.id}`;

            return (
              <div key={group.id} className="rounded-xl">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleGroup(group.id)}
                  title={collapsed ? group.label : undefined}
                  className={`flex w-full items-center rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                    collapsed ? "justify-center" : "justify-between"
                  } ${
                    hasActiveChild
                      ? "border border-teal-300/35 bg-teal-400/15 text-white shadow-[0_0_16px_rgba(45,212,191,0.16)]"
                      : "border border-transparent text-slate-200/85 hover:border-white/10 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-950/40 text-xs text-cyan-200">
                      {group.shortIcon}
                    </span>
                    {!collapsed && <span className="truncate">{group.label}</span>}
                  </span>
                  {!collapsed && (
                    <span
                      className={`text-[10px] text-cyan-200/75 transition-transform duration-200 motion-reduce:transition-none ${
                        isOpen ? "rotate-180" : "rotate-0"
                      }`}
                    >
                      ▾
                    </span>
                  )}
                </button>

                {!collapsed && isOpen && (
                  <div id={panelId} className="mt-1 space-y-0.5 pl-4">
                    {group.items.map((item) => {
                      const hasChildren = Boolean(item.children && item.children.length > 0);
                      const isActive =
                        activeSection === item.id ||
                        Boolean(item.children?.some((c) => c.id === activeSection));
                      const subKey = `${group.id}:${item.label}`;
                      const isSubOpen = Boolean(openGroups[subKey] || isActive);

                      if (hasChildren && item.children) {
                        return (
                          <div key={subKey} className="space-y-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenGroups((prev) => ({
                                  [group.id]: true,
                                  [subKey]: !isSubOpen,
                                }))
                              }
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition ${
                                isActive
                                  ? "font-semibold text-teal-200"
                                  : "text-slate-300/85 hover:bg-white/5 hover:text-white"
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300/70" />
                                <span>{item.label}</span>
                              </span>
                              <span className="text-[10px] opacity-75">{isSubOpen ? "▾" : "▸"}</span>
                            </button>
                            {isSubOpen && (
                              <div className="space-y-0.5 pl-4">
                                {item.children.map((sub) => {
                                  const subActive = activeSection === sub.id;
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => handleSelectItem(sub.id)}
                                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs transition ${
                                        subActive
                                          ? "border border-cyan-300/40 bg-gradient-to-r from-emerald-400/20 via-teal-400/20 to-indigo-500/20 font-semibold text-white shadow-[0_0_14px_rgba(34,211,238,0.2)]"
                                          : "border border-transparent text-slate-300/80 hover:bg-white/5 hover:text-white"
                                      }`}
                                    >
                                      <span
                                        aria-hidden="true"
                                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                          subActive
                                            ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]"
                                            : "bg-slate-400/60"
                                        }`}
                                      />
                                      <span className="truncate">{sub.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectItem(item.id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs transition motion-reduce:transition-none ${
                            isActive
                              ? "border border-cyan-300/40 bg-gradient-to-r from-emerald-400/20 via-teal-400/20 to-indigo-500/20 font-semibold text-white shadow-[0_0_14px_rgba(34,211,238,0.2)]"
                              : "border border-transparent text-slate-300/80 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              isActive
                                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]"
                                : "bg-slate-400/60"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Pinned Active Tenant Card (shrink-0, never overlaps nav) */}
        <div className="shrink-0 border-t border-white/10 p-3">
          {collapsed ? (
            <div
              title={activeMembership?.tenant_name || "Active Tenant"}
              className="ece-glass-panel mx-auto flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold text-teal-200"
            >
              {activeMembership?.tenant_name?.slice(0, 1).toUpperCase() || "T"}
            </div>
          ) : (
            <div className="ece-glass-panel rounded-2xl p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                Active Tenant
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-white">
                {activeMembership?.tenant_name || "No Tenant"}
              </p>
              <p className="truncate text-[11px] text-slate-300/75">
                {activeMembership?.company_name || "Select workspace"}
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Right Column: Fixed Top Navbar + Scrollable Main Area */}
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact Top Navbar (h-16 shrink-0) */}
        <header className="ece-glass-card relative z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-x-0 border-t-0 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                emitWaterRipple();
                setMobileOpen(true);
              }}
              aria-label="Open sidebar"
              className="rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white lg:hidden"
            >
              ☰
            </button>

            <div className="flex items-center gap-2 rounded-full border border-teal-300/35 bg-teal-400/10 px-3 py-1 text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              <span className="max-w-[140px] truncate font-semibold text-white">
                {activeMembership?.tenant_name || "Workspace"}
              </span>
              {activeTenantId && (
                <span className="hidden font-mono text-[10px] text-cyan-200/80 sm:inline">
                  · {activeTenantId.slice(0, 8)}
                </span>
              )}
            </div>

            {companies.length > 0 && (
              <select
                aria-label="Active company context"
                value={selectedCompanyId}
                onChange={(e) => {
                  emitWaterRipple();
                  setSelectedCompanyId(e.target.value);
                  authStorage.setActiveCompanyId(e.target.value);
                }}
                className="hidden rounded-xl border border-white/15 bg-slate-950/60 px-2.5 py-1 text-xs text-cyan-100 outline-none focus:border-teal-400/60 sm:block"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            {branches.length > 0 && (
              <select
                aria-label="Active branch context"
                value={selectedBranchId}
                onChange={(e) => {
                  emitWaterRipple();
                  setSelectedBranchId(e.target.value);
                  authStorage.setActiveBranchId(e.target.value);
                }}
                className="hidden rounded-xl border border-white/15 bg-slate-950/60 px-2.5 py-1 text-xs text-teal-100 outline-none focus:border-teal-400/60 xl:block"
              >
                <option value="" className="bg-slate-900 text-white">
                  All Branches
                </option>
                {branches
                  .filter((b) => !selectedCompanyId || b.company_id === selectedCompanyId)
                  .map((b) => (
                    <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                      {b.name}
                    </option>
                  ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules..."
              aria-label="Search workspace modules"
              className="hidden w-48 rounded-xl border border-white/15 bg-slate-950/50 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 outline-none transition focus:border-teal-400/60 md:block"
            />

            <button
              type="button"
              onClick={() => handleSelectItem("pos")}
              className="rounded-xl border border-cyan-300/35 bg-cyan-400/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
            >
              POS
            </button>

            <span className="hidden rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 tabular-nums xl:inline-block">
              {nowText}
            </span>

            {/* Notification Bell Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  emitWaterRipple();
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-xs text-cyan-100 transition hover:border-teal-300/50"
              >
                🔔
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </button>

              {notifOpen && (
                <div className="ece-glass-card absolute right-0 mt-2 w-64 rounded-2xl p-3.5 text-xs shadow-2xl">
                  <p className="font-semibold text-white">Platform Notifications</p>
                  <p className="mt-1.5 text-slate-200/80">
                    PostgreSQL RLS and Redis tenant scope guard are active for your session.
                  </p>
                </div>
              )}
            </div>

            {/* Admin / User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  emitWaterRipple();
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:border-teal-300/50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 text-[11px] font-bold text-slate-950">
                  {user?.full_name?.slice(0, 1).toUpperCase() || "U"}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">
                  {user?.full_name || "Account"}
                </span>
                <span className="text-[10px] opacity-75">▾</span>
              </button>

              {profileOpen && (
                <div className="ece-glass-card absolute right-0 mt-2 w-56 rounded-2xl p-3 text-xs shadow-2xl">
                  <p className="truncate font-semibold text-white">{user?.full_name}</p>
                  <p className="truncate text-[11px] text-slate-300/80">{user?.email}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-teal-300">
                    Role: {activeMembership?.role_name || "Member"}
                  </p>
                  <div className="my-2.5 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-left font-semibold text-rose-200 transition hover:bg-rose-500/25"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Scroll Area */}
        <main className="flex flex-1 flex-col overflow-y-auto p-6 pb-4">
          <div className="mx-auto w-full max-w-6xl flex-1">{children}</div>

          {/* Glass Workspace Footer */}
          <footer className="ece-glass-card mx-auto mt-8 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3 text-[11px] text-slate-300/85">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              <span>
                © {new Date().getFullYear()}{" "}
                <strong className="font-semibold text-white">NextGen Commerce Ecosystem</strong>
              </span>
              <span className="hidden text-cyan-200/60 sm:inline">· Modular SaaS Core</span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href="http://localhost:8000/api/v1/docs/"
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-cyan-200"
              >
                API Docs
              </a>
              <button
                type="button"
                onClick={() => handleSelectItem("security")}
                className="transition hover:text-cyan-200"
              >
                Security &amp; RLS
              </button>
              <button
                type="button"
                onClick={() => handleSelectItem("domains")}
                className="transition hover:text-cyan-200"
              >
                Domains
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
