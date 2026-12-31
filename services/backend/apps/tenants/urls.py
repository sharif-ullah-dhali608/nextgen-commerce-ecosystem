"""Tenant URL routes under /api/v1/tenants/."""

from django.urls import path

from apps.tenants.org_views import (
    BranchDetailView,
    BranchListCreateView,
    CompanyDetailView,
    CompanyListCreateView,
    WarehouseDetailView,
    WarehouseListCreateView,
)
from apps.tenants.views import (
    TenantDomainListCreateView,
    TenantDomainSetPrimaryView,
    TenantDomainVerifyView,
)

urlpatterns = [
    path("domains", TenantDomainListCreateView.as_view(), name="tenant-domain-list-create"),
    path("domains/<uuid:domain_id>/verify", TenantDomainVerifyView.as_view(), name="tenant-domain-verify"),
    path("domains/<uuid:domain_id>/set-primary", TenantDomainSetPrimaryView.as_view(), name="tenant-domain-set-primary"),
    path("companies", CompanyListCreateView.as_view(), name="tenant-company-list-create"),
    path("companies/<uuid:company_id>", CompanyDetailView.as_view(), name="tenant-company-detail"),
    path("branches", BranchListCreateView.as_view(), name="tenant-branch-list-create"),
    path("branches/<uuid:branch_id>", BranchDetailView.as_view(), name="tenant-branch-detail"),
    path("warehouses", WarehouseListCreateView.as_view(), name="tenant-warehouse-list-create"),
    path("warehouses/<uuid:warehouse_id>", WarehouseDetailView.as_view(), name="tenant-warehouse-detail"),
]
