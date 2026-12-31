"""Tenant-scoped DRF ViewSets for Procurement (Suppliers & Purchases)."""

from apps.catalog.views import TenantScopedModelViewSet
from apps.procurement.models import Purchase, Supplier
from apps.procurement.serializers import PurchaseSerializer, SupplierSerializer


class SupplierViewSet(TenantScopedModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    audit_resource_type = "supplier"

    def list(self, request, *args, **kwargs):
        tenant_id = getattr(request, "tenant_id")
        if not Supplier.objects.filter(tenant_id=tenant_id).exists():
            Supplier.objects.create(tenant_id=tenant_id, name="Default Wholesale Supplier", phone="+8801700000000")
        return super().list(request, *args, **kwargs)


class PurchaseViewSet(TenantScopedModelViewSet):
    queryset = Purchase.objects.select_related("supplier", "branch").prefetch_related("items__product")
    serializer_class = PurchaseSerializer
    audit_resource_type = "purchase"
