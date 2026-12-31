"""Platform Owner / Super Admin URL routes under /api/v1/platform/."""

from django.urls import path

from apps.tenants.platform_views import (
    PlatformAuditEventListView,
    PlatformDomainListView,
    PlatformDomainRecheckView,
    PlatformTenantListView,
    PlatformTenantStatusView,
)

urlpatterns = [
    path("tenants/", PlatformTenantListView.as_view(), name="platform-tenant-list"),
    path("tenants/<uuid:tenant_id>/status/", PlatformTenantStatusView.as_view(), name="platform-tenant-status"),
    path("domains/", PlatformDomainListView.as_view(), name="platform-domain-list"),
    path("domains/<uuid:domain_id>/recheck/", PlatformDomainRecheckView.as_view(), name="platform-domain-recheck"),
    path("audit-events/", PlatformAuditEventListView.as_view(), name="platform-audit-list"),
]
