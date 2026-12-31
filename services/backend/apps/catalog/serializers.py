"""Tenant-scoped DRF serializers for Catalog & Settings modules."""

from typing import Any

from rest_framework import serializers

from apps.catalog.models import Brand, Category, Currency, Product, ProductImage, StorageBox, TaxRate, Unit
from apps.tenants.models import Branch


def validate_tenant_branches(branches: list[Branch], tenant_id: str | None) -> list[Branch]:
    for b in branches:
        if tenant_id and str(b.tenant_id) != str(tenant_id):
            raise serializers.ValidationError("One or more selected branches do not belong to the active tenant.")
    return branches


class CurrencySerializer(serializers.ModelSerializer):
    active_branches = serializers.PrimaryKeyRelatedField(many=True, queryset=Branch.objects.all(), required=False)

    class Meta:
        model = Currency
        fields = [
            "id", "tenant_id", "name", "code", "symbol_left", "symbol_right",
            "decimal_place", "active_branches", "status", "sort_order", "created_at",
        ]
        read_only_fields = ["id", "tenant_id", "created_at"]

    def validate_active_branches(self, value: list[Branch]) -> list[Branch]:
        request = self.context.get("request")
        return validate_tenant_branches(value, getattr(request, "tenant_id", None) if request else None)


class TaxRateSerializer(serializers.ModelSerializer):
    available_branches = serializers.PrimaryKeyRelatedField(many=True, queryset=Branch.objects.all(), required=False)

    class Meta:
        model = TaxRate
        fields = [
            "id", "tenant_id", "name", "code_name", "rate_percent",
            "available_branches", "status", "sort_order", "created_at",
        ]
        read_only_fields = ["id", "tenant_id", "created_at"]

    def validate_available_branches(self, value: list[Branch]) -> list[Branch]:
        request = self.context.get("request")
        return validate_tenant_branches(value, getattr(request, "tenant_id", None) if request else None)


class CategorySerializer(serializers.ModelSerializer):
    available_branches = serializers.PrimaryKeyRelatedField(many=True, queryset=Branch.objects.all(), required=False)
    parent_name = serializers.CharField(source="parent_category.name", read_only=True, default="")

    class Meta:
        model = Category
        fields = [
            "id", "tenant_id", "thumbnail", "name", "code", "slug",
            "parent_category", "parent_name", "details", "available_branches",
            "status", "visibility_on_pos", "sort_order", "created_at",
        ]
        read_only_fields = ["id", "tenant_id", "parent_name", "created_at"]

    def validate_parent_category(self, value: Category | None) -> Category | None:
        request = self.context.get("request")
        tenant_id = getattr(request, "tenant_id", None) if request else None
        if value and tenant_id and str(value.tenant_id) != str(tenant_id):
            raise serializers.ValidationError("Parent category does not belong to the active tenant.")
        return value

    def validate_available_branches(self, value: list[Branch]) -> list[Branch]:
        request = self.context.get("request")
        return validate_tenant_branches(value, getattr(request, "tenant_id", None) if request else None)


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ["id", "tenant_id", "thumbnail", "name", "code_name", "details", "status", "sort_order", "created_at"]
        read_only_fields = ["id", "tenant_id", "created_at"]


class UnitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Unit
        fields = ["id", "tenant_id", "name", "short_name", "status", "created_at"]
        read_only_fields = ["id", "tenant_id", "created_at"]


class StorageBoxSerializer(serializers.ModelSerializer):
    active_branches = serializers.PrimaryKeyRelatedField(many=True, queryset=Branch.objects.all(), required=False)

    class Meta:
        model = StorageBox
        fields = [
            "id", "tenant_id", "name", "code_name", "barcode_id", "shelf_rack_number",
            "storage_type", "max_capacity_qty", "details", "active_branches",
            "status", "sort_order", "created_at",
        ]
        read_only_fields = ["id", "tenant_id", "created_at"]

    def validate_active_branches(self, value: list[Branch]) -> list[Branch]:
        request = self.context.get("request")
        return validate_tenant_branches(value, getattr(request, "tenant_id", None) if request else None)


class ProductSerializer(serializers.ModelSerializer):
    available_branches = serializers.PrimaryKeyRelatedField(many=True, queryset=Branch.objects.all(), required=False)
    category_name = serializers.CharField(source="category.name", read_only=True)
    brand_name = serializers.CharField(source="brand.name", read_only=True, default="")
    unit_name = serializers.CharField(source="unit.short_name", read_only=True)
    gallery_images = serializers.ListField(child=serializers.CharField(), write_only=True, required=False)

    class Meta:
        model = Product
        fields = [
            "id", "tenant_id", "name", "product_code", "barcode_symbology",
            "category", "category_name", "brand", "brand_name", "unit", "unit_name",
            "box_shelf", "currency", "purchase_price", "profit_percent",
            "selling_price", "wholesale_price", "tax_rate", "tax_method",
            "opening_stock", "current_stock", "alert_quantity", "expire_date",
            "sort_order", "status", "description", "thumbnail",
            "available_branches", "gallery_images", "created_at",
        ]
        read_only_fields = ["id", "tenant_id", "category_name", "brand_name", "unit_name", "current_stock", "created_at"]

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        request = self.context.get("request")
        tenant_id = getattr(request, "tenant_id", None) if request else None
        for fk_field in ("category", "brand", "unit", "box_shelf", "currency", "tax_rate"):
            obj = attrs.get(fk_field)
            if obj and tenant_id and str(obj.tenant_id) != str(tenant_id):
                raise serializers.ValidationError({fk_field: f"{fk_field} does not belong to the active tenant."})
        if "available_branches" in attrs:
            validate_tenant_branches(attrs["available_branches"], tenant_id)
        return attrs

    def create(self, validated_data: dict[str, Any]) -> Product:
        gallery = validated_data.pop("gallery_images", [])
        branches = validated_data.pop("available_branches", [])
        opening = validated_data.get("opening_stock", 0)
        validated_data["current_stock"] = opening
        if gallery and not validated_data.get("thumbnail"):
            validated_data["thumbnail"] = gallery[0]
        product = Product.objects.create(**validated_data)
        if branches:
            product.available_branches.set(branches)
        for idx, img in enumerate(gallery):
            ProductImage.objects.create(tenant_id=product.tenant_id, product=product, image_data=img, sort_order=idx)
        return product

    def update(self, instance: Product, validated_data: dict[str, Any]) -> Product:
        gallery = validated_data.pop("gallery_images", None)
        branches = validated_data.pop("available_branches", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if branches is not None:
            instance.available_branches.set(branches)
        if gallery is not None:
            instance.gallery.all().delete()
            for idx, img in enumerate(gallery):
                ProductImage.objects.create(tenant_id=instance.tenant_id, product=instance, image_data=img, sort_order=idx)
        return instance
