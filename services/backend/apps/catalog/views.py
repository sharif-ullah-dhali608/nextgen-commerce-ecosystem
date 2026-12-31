"""Tenant-scoped DRF ViewSets for Catalog & Settings modules."""

from pathlib import Path
from typing import Any
import uuid

from django.conf import settings
from django.core.files.storage import default_storage
from rest_framework import permissions, status, viewsets
from rest_framework.parsers import MultiPartParser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record_audit_event
from apps.catalog.models import Brand, Category, Currency, Product, StorageBox, TaxRate, Unit
from apps.catalog.serializers import (
    BrandSerializer,
    CategorySerializer,
    CurrencySerializer,
    ProductSerializer,
    StorageBoxSerializer,
    TaxRateSerializer,
    UnitSerializer,
)
from apps.tenants.permissions import HasActiveTenantMembership, HasTenantAdminRole


class TenantScopedModelViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]
    audit_resource_type = "catalog_item"

    def get_queryset(self):
        tenant_id = getattr(self.request, "tenant_id")
        return super().get_queryset().filter(tenant_id=tenant_id)

    def perform_create(self, serializer: Any) -> None:
        tenant_id = getattr(self.request, "tenant_id")
        instance = serializer.save(tenant_id=tenant_id)
        record_audit_event(
            action=f"{self.audit_resource_type}.created",
            resource_type=self.audit_resource_type,
            resource_id=instance.id,
            tenant_id=tenant_id,
            actor_user_id=self.request.user.id,
        )

    def perform_update(self, serializer: Any) -> None:
        tenant_id = getattr(self.request, "tenant_id")
        instance = serializer.save()
        record_audit_event(
            action=f"{self.audit_resource_type}.updated",
            resource_type=self.audit_resource_type,
            resource_id=instance.id,
            tenant_id=tenant_id,
            actor_user_id=self.request.user.id,
        )

    def perform_destroy(self, instance: Any) -> None:
        tenant_id = getattr(self.request, "tenant_id")
        rid = instance.id
        instance.delete()
        record_audit_event(
            action=f"{self.audit_resource_type}.deleted",
            resource_type=self.audit_resource_type,
            resource_id=rid,
            tenant_id=tenant_id,
            actor_user_id=self.request.user.id,
        )


class CurrencyViewSet(TenantScopedModelViewSet):
    queryset = Currency.objects.prefetch_related("active_branches")
    serializer_class = CurrencySerializer
    audit_resource_type = "currency"


class TaxRateViewSet(TenantScopedModelViewSet):
    queryset = TaxRate.objects.prefetch_related("available_branches")
    serializer_class = TaxRateSerializer
    audit_resource_type = "tax_rate"


class CategoryViewSet(TenantScopedModelViewSet):
    queryset = Category.objects.select_related("parent_category").prefetch_related("available_branches")
    serializer_class = CategorySerializer
    audit_resource_type = "category"


class BrandViewSet(TenantScopedModelViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    audit_resource_type = "brand"


class UnitViewSet(TenantScopedModelViewSet):
    queryset = Unit.objects.all()
    serializer_class = UnitSerializer
    audit_resource_type = "unit"

    def list(self, request, *args, **kwargs):
        tenant_id = getattr(request, "tenant_id")
        if not Unit.objects.filter(tenant_id=tenant_id).exists():
            Unit.objects.create(tenant_id=tenant_id, name="Piece", short_name="pcs")
            Unit.objects.create(tenant_id=tenant_id, name="Kilogram", short_name="kg")
            Unit.objects.create(tenant_id=tenant_id, name="Box", short_name="box")
        return super().list(request, *args, **kwargs)


class StorageBoxViewSet(TenantScopedModelViewSet):
    queryset = StorageBox.objects.prefetch_related("active_branches")
    serializer_class = StorageBoxSerializer
    audit_resource_type = "storage_box"


class ProductViewSet(TenantScopedModelViewSet):
    queryset = Product.objects.select_related("category", "brand", "unit", "box_shelf", "currency", "tax_rate").prefetch_related("available_branches")
    serializer_class = ProductSerializer
    audit_resource_type = "product"

    def get_queryset(self):
        qs = super().get_queryset()
        category_id = self.request.query_params.get("category_id")
        brand_id = self.request.query_params.get("brand_id")
        status_param = self.request.query_params.get("status")
        search = self.request.query_params.get("search", "").strip()
        if category_id:
            qs = qs.filter(category_id=category_id)
        if brand_id:
            qs = qs.filter(brand_id=brand_id)
        if status_param in ("true", "false"):
            qs = qs.filter(status=(status_param == "true"))
        if search:
            qs = qs.filter(name__icontains=search) | qs.filter(product_code__icontains=search)
        return qs


class CatalogImageUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]
    parser_classes = [MultiPartParser]

    def post(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        file_obj = request.FILES.get("file")
        if not file_obj:
            return Response({"code": "file_required", "message": "Image file is required."}, status=status.HTTP_400_BAD_REQUEST)

        ext = Path(file_obj.name).suffix.lower() or ".png"
        rel_path = f"tenants/{tenant_id}/products/{uuid.uuid4()}{ext}"
        saved_path = default_storage.save(rel_path, file_obj)
        url = request.build_absolute_uri(f"{settings.MEDIA_URL}{saved_path}")
        return Response({"url": url, "path": saved_path}, status=status.HTTP_201_CREATED)
