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

export interface Membership {
  id: string;
  tenant_id: string;
  tenant_name: string;
  tenant_slug: string;
  tenant_status: string;
  company_id: string;
  company_name: string;
  role_code: string;
  role_name: string;
  is_active: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: UserProfile;
  memberships: Membership[];
  domain?: string;
}

export interface MeResponse {
  user: UserProfile;
  active_tenant_id: string | null;
  memberships: Membership[];
}

export interface TenantDomain {
  id: string;
  tenant_id: string;
  domain: string;
  domain_type: "subdomain" | "custom";
  verification_token: string;
  status: "pending" | "verified" | "failed";
  is_primary: boolean;
  verified_at: string | null;
  created_at: string;
  cname_target: string;
  txt_record_host: string;
}

export interface Company {
  id: string;
  tenant_id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export interface Branch {
  id: string;
  tenant_id: string;
  company_id: string;
  name: string;
  code: string;
  address: string;
  is_active: boolean;
  created_at: string;
}

export interface Warehouse {
  id: string;
  tenant_id: string;
  company_id: string;
  branch_id: string | null;
  name: string;
  code: string;
  is_active: boolean;
  created_at: string;
}

export interface RoleInfo {
  id: string;
  code: string;
  name: string;
  description: string;
  total_users?: number;
}

export interface TeamMember {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  company_id: string;
  company_name: string;
  role_code: string;
  role_name: string;
  is_active: boolean;
  created_at: string;
}

export interface StaffInvitation {
  id: string;
  tenant_id: string;
  company_id: string;
  company_name: string;
  role_code: string;
  role_name: string;
  email: string;
  token: string;
  status: "pending" | "accepted" | "revoked";
  accepted_at: string | null;
  created_at: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

const STORAGE_KEYS = {
  access: "ece_access_token",
  refresh: "ece_refresh_token",
  tenantId: "ece_active_tenant_id",
  companyId: "ece_active_company_id",
  branchId: "ece_active_branch_id",
} as const;

export const authStorage = {
  getAccessToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEYS.access);
  },
  getRefreshToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEYS.refresh);
  },
  getActiveTenantId(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEYS.tenantId);
  },
  setSession(access: string, refresh: string, tenantId?: string | null): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEYS.access, access);
    localStorage.setItem(STORAGE_KEYS.refresh, refresh);
    if (tenantId) {
      localStorage.setItem(STORAGE_KEYS.tenantId, tenantId);
    }
  },
  setActiveTenantId(tenantId: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEYS.tenantId, tenantId);
  },
  getActiveCompanyId(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEYS.companyId);
  },
  setActiveCompanyId(companyId: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEYS.companyId, companyId);
  },
  getActiveBranchId(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEYS.branchId);
  },
  setActiveBranchId(branchId: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEYS.branchId, branchId);
  },
  clear(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(STORAGE_KEYS.access);
    localStorage.removeItem(STORAGE_KEYS.refresh);
    localStorage.removeItem(STORAGE_KEYS.tenantId);
    localStorage.removeItem(STORAGE_KEYS.companyId);
    localStorage.removeItem(STORAGE_KEYS.branchId);
  },
};

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; tenantIdOverride?: string } = {}
): Promise<T> {
  const { skipAuth = false, tenantIdOverride, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (!headers.has("Content-Type") && rest.body) {
    headers.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const token = authStorage.getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const activeTenantId = tenantIdOverride ?? authStorage.getActiveTenantId();
  if (activeTenantId) {
    headers.set("X-Tenant-ID", activeTenantId);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const envelope: ApiErrorEnvelope =
      data && typeof data === "object" && "code" in data
        ? data
        : {
            code: "http_error",
            message: `Request failed with status ${response.status}`,
          };
    throw new ApiClientError(response.status, envelope);
  }

  return data as T;
}

export const authApi = {
  register(payload: {
    email: string;
    password: string;
    full_name: string;
    tenant_name: string;
    company_name?: string;
    country_code?: string;
  }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify(payload),
    });
  },

  me(tenantIdOverride?: string): Promise<MeResponse> {
    return apiRequest<MeResponse>("/api/v1/auth/me", {
      method: "GET",
      tenantIdOverride,
    });
  },
};

export const domainsApi = {
  list(): Promise<{ domains: TenantDomain[] }> {
    return apiRequest<{ domains: TenantDomain[] }>("/api/v1/tenants/domains", {
      method: "GET",
    });
  },

  create(domain: string): Promise<TenantDomain> {
    return apiRequest<TenantDomain>("/api/v1/tenants/domains", {
      method: "POST",
      body: JSON.stringify({ domain }),
    });
  },

  verify(domainId: string): Promise<TenantDomain> {
    return apiRequest<TenantDomain>(`/api/v1/tenants/domains/${domainId}/verify`, {
      method: "POST",
    });
  },

  setPrimary(domainId: string): Promise<TenantDomain> {
    return apiRequest<TenantDomain>(`/api/v1/tenants/domains/${domainId}/set-primary`, {
      method: "POST",
    });
  },
};

export const orgApi = {
  listCompanies(): Promise<{ companies: Company[] }> {
    return apiRequest<{ companies: Company[] }>("/api/v1/tenants/companies", { method: "GET" });
  },
  createCompany(name: string): Promise<Company> {
    return apiRequest<Company>("/api/v1/tenants/companies", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },
  listBranches(companyId?: string): Promise<{ branches: Branch[] }> {
    const qs = companyId ? `?company_id=${encodeURIComponent(companyId)}` : "";
    return apiRequest<{ branches: Branch[] }>(`/api/v1/tenants/branches${qs}`, { method: "GET" });
  },
  createBranch(payload: {
    company: string;
    name: string;
    code?: string;
    address?: string;
  }): Promise<Branch> {
    return apiRequest<Branch>("/api/v1/tenants/branches", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  listWarehouses(companyId?: string): Promise<{ warehouses: Warehouse[] }> {
    const qs = companyId ? `?company_id=${encodeURIComponent(companyId)}` : "";
    return apiRequest<{ warehouses: Warehouse[] }>(`/api/v1/tenants/warehouses${qs}`, {
      method: "GET",
    });
  },
  createWarehouse(payload: {
    company: string;
    branch?: string | null;
    name: string;
    code?: string;
  }): Promise<Warehouse> {
    return apiRequest<Warehouse>("/api/v1/tenants/warehouses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export const teamApi = {
  listRoles(): Promise<{ roles: RoleInfo[] }> {
    return apiRequest<{ roles: RoleInfo[] }>("/api/v1/team/roles", { method: "GET" });
  },
  createRole(payload: { name: string; code?: string; description?: string }): Promise<RoleInfo> {
    return apiRequest<RoleInfo>("/api/v1/team/roles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  deleteRole(roleId: string): Promise<void> {
    return apiRequest<void>(`/api/v1/team/roles/${roleId}`, { method: "DELETE" });
  },
  listMembers(): Promise<{ members: TeamMember[] }> {
    return apiRequest<{ members: TeamMember[] }>("/api/v1/team/members", { method: "GET" });
  },
  updateMember(
    membershipId: string,
    payload: { role_code?: string; is_active?: boolean }
  ): Promise<TeamMember> {
    return apiRequest<TeamMember>(`/api/v1/team/members/${membershipId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  listInvitations(): Promise<{ invitations: StaffInvitation[] }> {
    return apiRequest<{ invitations: StaffInvitation[] }>("/api/v1/team/invitations", {
      method: "GET",
    });
  },
  createInvitation(payload: {
    email: string;
    company_id: string;
    role_code: string;
  }): Promise<StaffInvitation> {
    return apiRequest<StaffInvitation>("/api/v1/team/invitations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  revokeInvitation(invitationId: string): Promise<StaffInvitation> {
    return apiRequest<StaffInvitation>(`/api/v1/team/invitations/${invitationId}/revoke`, {
      method: "POST",
    });
  },
  acceptInvitation(token: string): Promise<{ invitation: StaffInvitation; membership: TeamMember }> {
    return apiRequest<{ invitation: StaffInvitation; membership: TeamMember }>(
      "/api/v1/team/invitations/accept",
      {
        method: "POST",
        body: JSON.stringify({ token }),
      }
    );
  },
};

export interface CatalogItemBase {
  id: string;
  tenant_id: string;
  status: boolean;
  sort_order?: number;
  created_at: string;
}

export interface CurrencyItem extends CatalogItemBase {
  name: string;
  code: string;
  symbol_left: string;
  symbol_right: string;
  decimal_place: number;
  active_branches: string[];
}

export interface TaxRateItem extends CatalogItemBase {
  name: string;
  code_name: string;
  rate_percent: string;
  available_branches: string[];
}

export interface CategoryItem extends CatalogItemBase {
  thumbnail: string;
  name: string;
  code: string;
  slug: string;
  parent_category: string | null;
  parent_name: string;
  details: string;
  available_branches: string[];
  visibility_on_pos: boolean;
}

export interface BrandItem extends CatalogItemBase {
  thumbnail: string;
  name: string;
  code_name: string;
  details: string;
}

export interface UnitItem {
  id: string;
  name: string;
  short_name: string;
  status: boolean;
}

export interface StorageBoxItem extends CatalogItemBase {
  name: string;
  code_name: string;
  barcode_id: string;
  shelf_rack_number: string;
  storage_type: string;
  max_capacity_qty: number;
  details: string;
  active_branches: string[];
}

export interface ProductItem extends CatalogItemBase {
  name: string;
  product_code: string;
  barcode_symbology: string;
  category: string;
  category_name: string;
  brand: string | null;
  brand_name: string;
  unit: string;
  unit_name: string;
  box_shelf: string | null;
  currency: string | null;
  purchase_price: string;
  profit_percent: string;
  selling_price: string;
  wholesale_price: string | null;
  tax_rate: string | null;
  tax_method: "exclusive" | "inclusive";
  opening_stock: string;
  current_stock: string;
  alert_quantity: string;
  expire_date: string | null;
  description: string;
  thumbnail: string;
  available_branches: string[];
}

export interface SupplierItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  status: boolean;
}

export const catalogApi = {
  listCategories: () => apiRequest<CategoryItem[]>("/api/v1/catalog/categories"),
  createCategory: (payload: Record<string, unknown>) =>
    apiRequest<CategoryItem>("/api/v1/catalog/categories", { method: "POST", body: JSON.stringify(payload) }),
  updateCategory: (id: string, payload: Record<string, unknown>) =>
    apiRequest<CategoryItem>(`/api/v1/catalog/categories/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteCategory: (id: string) => apiRequest<void>(`/api/v1/catalog/categories/${id}`, { method: "DELETE" }),

  listCurrencies: () => apiRequest<CurrencyItem[]>("/api/v1/catalog/currencies"),
  createCurrency: (payload: Record<string, unknown>) =>
    apiRequest<CurrencyItem>("/api/v1/catalog/currencies", { method: "POST", body: JSON.stringify(payload) }),
  updateCurrency: (id: string, payload: Record<string, unknown>) =>
    apiRequest<CurrencyItem>(`/api/v1/catalog/currencies/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteCurrency: (id: string) => apiRequest<void>(`/api/v1/catalog/currencies/${id}`, { method: "DELETE" }),

  listBrands: () => apiRequest<BrandItem[]>("/api/v1/catalog/brands"),
  createBrand: (payload: Record<string, unknown>) =>
    apiRequest<BrandItem>("/api/v1/catalog/brands", { method: "POST", body: JSON.stringify(payload) }),
  updateBrand: (id: string, payload: Record<string, unknown>) =>
    apiRequest<BrandItem>(`/api/v1/catalog/brands/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteBrand: (id: string) => apiRequest<void>(`/api/v1/catalog/brands/${id}`, { method: "DELETE" }),

  listTaxRates: () => apiRequest<TaxRateItem[]>("/api/v1/catalog/tax-rates"),
  createTaxRate: (payload: Record<string, unknown>) =>
    apiRequest<TaxRateItem>("/api/v1/catalog/tax-rates", { method: "POST", body: JSON.stringify(payload) }),
  updateTaxRate: (id: string, payload: Record<string, unknown>) =>
    apiRequest<TaxRateItem>(`/api/v1/catalog/tax-rates/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteTaxRate: (id: string) => apiRequest<void>(`/api/v1/catalog/tax-rates/${id}`, { method: "DELETE" }),

  listUnits: () => apiRequest<UnitItem[]>("/api/v1/catalog/units"),
  createUnit: (payload: Record<string, unknown>) =>
    apiRequest<UnitItem>("/api/v1/catalog/units", { method: "POST", body: JSON.stringify(payload) }),
  updateUnit: (id: string, payload: Record<string, unknown>) =>
    apiRequest<UnitItem>(`/api/v1/catalog/units/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteUnit: (id: string) => apiRequest<void>(`/api/v1/catalog/units/${id}`, { method: "DELETE" }),

  listBoxes: () => apiRequest<StorageBoxItem[]>("/api/v1/catalog/boxes"),
  createBox: (payload: Record<string, unknown>) =>
    apiRequest<StorageBoxItem>("/api/v1/catalog/boxes", { method: "POST", body: JSON.stringify(payload) }),
  updateBox: (id: string, payload: Record<string, unknown>) =>
    apiRequest<StorageBoxItem>(`/api/v1/catalog/boxes/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteBox: (id: string) => apiRequest<void>(`/api/v1/catalog/boxes/${id}`, { method: "DELETE" }),

  listProducts: (params?: { search?: string; category_id?: string; brand_id?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.category_id) qs.set("category_id", params.category_id);
    if (params?.brand_id) qs.set("brand_id", params.brand_id);
    if (params?.status) qs.set("status", params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest<ProductItem[]>(`/api/v1/catalog/products${suffix}`);
  },
  createProduct: (payload: Record<string, unknown>) =>
    apiRequest<ProductItem>("/api/v1/catalog/products", { method: "POST", body: JSON.stringify(payload) }),
  deleteProduct: (id: string) => apiRequest<void>(`/api/v1/catalog/products/${id}`, { method: "DELETE" }),
  uploadImage: async (file: File): Promise<{ url: string; path: string }> => {
    const formData = new FormData();
    formData.append("file", file);
    const headers = new Headers();
    const token = authStorage.getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    const tenantId = authStorage.getActiveTenantId();
    if (tenantId) headers.set("X-Tenant-ID", tenantId);
    const res = await fetch(`${API_BASE_URL}/api/v1/catalog/upload-image`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!res.ok) throw new Error("Image upload failed");
    return (await res.json()) as { url: string; path: string };
  },
};

export interface PurchaseRecord {
  id: string;
  reference_no: string;
  supplier_name: string;
  purchase_date: string;
  payable_amount: string;
  amount_paid: string;
  due_amount: string;
  payment_method: string;
  status: string;
  created_at: string;
}

export const procurementApi = {
  listSuppliers: () => apiRequest<SupplierItem[]>("/api/v1/procurement/suppliers"),
  listPurchases: () => apiRequest<PurchaseRecord[]>("/api/v1/procurement/purchases"),
  createPurchase: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/api/v1/procurement/purchases", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
