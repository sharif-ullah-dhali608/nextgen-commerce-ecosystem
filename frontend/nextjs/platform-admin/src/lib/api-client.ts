export interface ApiErrorEnvelope {
  code: string;
  message: string;
  details?: unknown;
  trace_id?: string;
}

export class ApiClientError extends Error {
  status: number;
  envelope: ApiErrorEnvelope;

  constructor(status: number, envelope: ApiErrorEnvelope) {
    super(envelope.message || "API request failed");
    this.status = status;
    this.envelope = envelope;
  }
}

export interface PlatformTenant {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended" | "archived";
  country_code: string;
  created_at: string;
  companies_count: number;
  branches_count: number;
  members_count: number;
  domains_count: number;
}

export interface PlatformDomain {
  id: string;
  tenant_id: string;
  tenant_name: string;
  tenant_slug: string;
  domain: string;
  domain_type: "subdomain" | "custom";
  status: "pending" | "verified" | "failed";
  is_primary: boolean;
  verified_at: string | null;
  created_at: string;
}

export interface PlatformAuditEvent {
  id: string;
  tenant_id: string | null;
  tenant_name: string | null;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string;
  metadata: Record<string, unknown>;
  trace_id: string;
  created_at: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

const TOKEN_KEY = "ece_platform_access_token";

export const platformAuthStorage = {
  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY);
  },
  setToken(token: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(TOKEN_KEY);
  },
};

async function platformRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);
  if (!headers.has("Content-Type") && rest.body) {
    headers.set("Content-Type", "application/json");
  }
  if (!skipAuth) {
    const token = platformAuthStorage.getToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...rest, headers });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const envelope: ApiErrorEnvelope =
      data && typeof data === "object" && "code" in data
        ? data
        : { code: "http_error", message: `Request failed with status ${res.status}` };
    throw new ApiClientError(res.status, envelope);
  }
  return data as T;
}

export const platformApi = {
  login(payload: { email: string; password: string }): Promise<{ access: string; refresh: string }> {
    return platformRequest<{ access: string; refresh: string }>("/api/v1/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify(payload),
    });
  },

  listTenants(params?: { search?: string; status?: string }): Promise<{ tenants: PlatformTenant[] }> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.status) qs.set("status", params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return platformRequest<{ tenants: PlatformTenant[] }>(`/api/v1/platform/tenants/${suffix}`);
  },

  updateTenantStatus(
    tenantId: string,
    payload: { status: "active" | "suspended" | "archived"; reason: string }
  ): Promise<{ id: string; status: string }> {
    return platformRequest<{ id: string; status: string }>(
      `/api/v1/platform/tenants/${tenantId}/status/`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },

  listDomains(status?: string): Promise<{ domains: PlatformDomain[] }> {
    const suffix = status ? `?status=${encodeURIComponent(status)}` : "";
    return platformRequest<{ domains: PlatformDomain[] }>(`/api/v1/platform/domains/${suffix}`);
  },

  recheckDomain(domainId: string): Promise<{ id: string; domain: string; status: string; reason: string }> {
    return platformRequest<{ id: string; domain: string; status: string; reason: string }>(
      `/api/v1/platform/domains/${domainId}/recheck/`,
      { method: "POST" }
    );
  },

  listAuditEvents(params?: {
    tenant_id?: string;
    action?: string;
  }): Promise<{ audit_events: PlatformAuditEvent[] }> {
    const qs = new URLSearchParams();
    if (params?.tenant_id) qs.set("tenant_id", params.tenant_id);
    if (params?.action) qs.set("action", params.action);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return platformRequest<{ audit_events: PlatformAuditEvent[] }>(
      `/api/v1/platform/audit-events/${suffix}`
    );
  },
};
