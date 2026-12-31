# Implementation Status & Development Roadmap

## Completed Phases

### Phase 1 — Platform Core & Auth
- **Local Infra (`docker-compose.local.yml`):** PostgreSQL 16 (`5432`), Redis 7 (`6379`), pgAdmin 4 (`5050`).
- **Multi-Tenant Isolation:** `TenantHostMiddleware` (Redis domain cache) + `TenantScopeMiddleware` (`X-Tenant-ID` guard, suspended tenant block, `app.current_tenant_id` PostgreSQL RLS).
- **Auth APIs (`/api/v1/auth/`):** Atomic `/register` (User + Tenant + Company + Subdomain + Owner Membership), `/login` (JWT + memberships), `/refresh`, `/me`.
- **Frontend (`tenant-admin`):** Split-screen Color Glass & Water Wave `/login`, `/register`, Security Check Captcha Modal, and `/workspace` dashboard.

### Phase 2A — Custom Domains & Tenant Settings
- **Domain APIs (`/api/v1/tenants/domains`):** List, add custom domain with verification token, DNS `TXT` verification (`dnspython`), and primary domain switching.
- **Frontend:** `/workspace/settings/domains` with `CNAME`/`TXT` instructions and verification status badges.

### Phase 2B — Organization, RBAC & Staff Management
- **Models & RLS:** `Company`, `Branch` (extended with store/POS operational controls), `Warehouse`, `Role` (tenant-scoped), `StaffInvitation`.
- **APIs:** `/api/v1/tenants/companies|branches|warehouses` and `/api/v1/team/roles|members|invitations` with `HasTenantAdminRole` RBAC and `audit_events`.
- **Frontend:** `/workspace/organization`, `/workspace/team`, `/workspace/users/roles` (User Group Management), and active company/branch context switcher.

### Phase 2C — Platform Owner / Super Admin Panel
- **Backend (`/api/v1/platform/`):** `IsPlatformSuperAdmin` guard (blocks tenant JWTs with `403`), tenant directory & status transitions (`active`/`suspended`/`archived` with audit reason), global domain recheck, and audit event viewer.
- **Frontend (`platform-admin` on port `3001`):** `/login`, `/`, `/domains`, `/audit-logs`.

### Phase 3 — Catalog, Inventory, Purchase, Barcode & Units
- **Backend (`/api/v1/catalog/` & `/api/v1/procurement/`):** `Currency`, `TaxRate`, `Category` (hierarchical + POS visibility), `Brand`, `Unit`, `StorageBox`, `Product` + `ProductImage` (project `media/` upload), `StockBalance` & `StockMovement` ledger, `Supplier`, and atomic `Purchase` confirmation.
- **Frontend (`tenant-admin`):**
  - Reusable `GlassDataTable` (`Print`, `Csv`, `Excel`, `Pdf`, `Copy` export, status filter, search, pagination, `StatusConfirmModal`, Edit/Delete).
  - Pages for Products (`/workspace/catalog/products`, `/add`, `/stock-alert`, `/barcodes`), Categories (`/workspace/catalog/categories`, `/add`, `/sub`, `/sub-sub`), Brands, Units, Storage Boxes, Currencies, Tax Rates, and Purchases (`/workspace/purchases`, `/add`, `/due`, `/returns`, `/logs`).
