"""Serializers for tenant domains."""

import re

from django.conf import settings
from rest_framework import serializers

from apps.tenants.models import Branch, Company, TenantDomain, Warehouse

DOMAIN_REGEX = re.compile(r"^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$")


class TenantDomainSerializer(serializers.ModelSerializer):
    cname_target = serializers.SerializerMethodField()
    txt_record_host = serializers.SerializerMethodField()

    class Meta:
        model = TenantDomain
        fields = [
            "id",
            "tenant_id",
            "domain",
            "domain_type",
            "verification_token",
            "status",
            "is_primary",
            "verified_at",
            "created_at",
            "cname_target",
            "txt_record_host",
        ]
        read_only_fields = fields

    def get_cname_target(self, _obj: TenantDomain) -> str:
        base_host = getattr(settings, "BASE_SUBDOMAIN_HOST", "ece.local")
        return f"edge.{base_host}"

    def get_txt_record_host(self, obj: TenantDomain) -> str:
        return f"_ece-verify.{obj.domain}"


class CreateCustomDomainSerializer(serializers.Serializer):
    domain = serializers.CharField(max_length=255)

    def validate_domain(self, value: str) -> str:
        normalized = value.strip().lower().rstrip(".")
        if "://" in normalized or "/" in normalized or ":" in normalized:
            raise serializers.ValidationError("Enter a bare hostname without protocol, port, or path.")
        if not DOMAIN_REGEX.fullmatch(normalized):
            raise serializers.ValidationError("Enter a valid domain name (e.g. shop.example.com).")
        if TenantDomain.objects.filter(domain=normalized).exists():
            raise serializers.ValidationError("This domain is already registered.")
        return normalized


class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ["id", "tenant_id", "name", "is_active", "created_at"]
        read_only_fields = ["id", "tenant_id", "created_at"]


class BranchSerializer(serializers.ModelSerializer):
    company_id = serializers.UUIDField(source="company.id", read_only=True)
    company = serializers.PrimaryKeyRelatedField(queryset=Company.objects.all(), write_only=False)

    class Meta:
        model = Branch
        fields = [
            "id",
            "tenant_id",
            "company",
            "company_id",
            "name",
            "code",
            "address",
            "is_active",
            "business_type",
            "official_email",
            "phone_code",
            "phone_number",
            "city_zip_code",
            "vat_bin_number",
            "timezone",
            "default_currency_id",
            "max_line_discount_pct",
            "max_invoice_discount_pct",
            "manager_approval_pct",
            "negative_stock_policy",
            "low_stock_alert",
            "daily_sales_target",
            "opening_time",
            "closing_time",
            "allow_manual_price",
            "allow_backdated_sales",
            "created_at",
        ]
        read_only_fields = ["id", "tenant_id", "company_id", "created_at"]

    def validate_company(self, value: Company) -> Company:
        request = self.context.get("request")
        tenant_id = getattr(request, "tenant_id", None) if request else None
        if tenant_id and str(value.tenant_id) != str(tenant_id):
            raise serializers.ValidationError("Company does not belong to the active tenant.")
        return value


class WarehouseSerializer(serializers.ModelSerializer):
    company_id = serializers.UUIDField(source="company.id", read_only=True)
    branch_id = serializers.UUIDField(source="branch.id", read_only=True, allow_null=True)

    class Meta:
        model = Warehouse
        fields = [
            "id",
            "tenant_id",
            "company",
            "company_id",
            "branch",
            "branch_id",
            "name",
            "code",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "tenant_id", "company_id", "branch_id", "created_at"]

    def validate(self, attrs: dict) -> dict:
        request = self.context.get("request")
        tenant_id = getattr(request, "tenant_id", None) if request else None
        company = attrs.get("company") or getattr(self.instance, "company", None)
        branch = attrs.get("branch") if "branch" in attrs else getattr(self.instance, "branch", None)

        if tenant_id and company and str(company.tenant_id) != str(tenant_id):
            raise serializers.ValidationError({"company": "Company does not belong to the active tenant."})
        if tenant_id and branch and str(branch.tenant_id) != str(tenant_id):
            raise serializers.ValidationError({"branch": "Branch does not belong to the active tenant."})
        if company and branch and str(branch.company_id) != str(company.id):
            raise serializers.ValidationError({"branch": "Branch must belong to the selected company."})
        return attrs
