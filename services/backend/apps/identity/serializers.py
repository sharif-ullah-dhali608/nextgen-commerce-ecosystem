"""Serializers for registration, login, memberships, and user profile."""

import re
from typing import Any

from django.conf import settings
from django.contrib.auth import authenticate
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.services import record_audit_event
from apps.identity.models import Membership, Role, User
from apps.tenants.models import Company, Tenant, TenantDomain


class MembershipSummarySerializer(serializers.ModelSerializer):
    tenant_id = serializers.UUIDField(source="tenant.id")
    tenant_name = serializers.CharField(source="tenant.name")
    tenant_slug = serializers.CharField(source="tenant.slug")
    tenant_status = serializers.CharField(source="tenant.status")
    company_id = serializers.UUIDField(source="company.id")
    company_name = serializers.CharField(source="company.name")
    role_code = serializers.CharField(source="role.code")
    role_name = serializers.CharField(source="role.name")

    class Meta:
        model = Membership
        fields = [
            "id",
            "tenant_id",
            "tenant_name",
            "tenant_slug",
            "tenant_status",
            "company_id",
            "company_name",
            "role_code",
            "role_name",
            "is_active",
        ]


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "full_name", "is_active", "created_at"]


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    full_name = serializers.CharField(max_length=150)
    tenant_name = serializers.CharField(max_length=150)
    tenant_slug = serializers.SlugField(max_length=100, required=False, allow_blank=True)
    company_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    country_code = serializers.CharField(max_length=2, required=False, default="US")

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate_country_code(self, value: str) -> str:
        cleaned = value.strip().upper()
        if not re.fullmatch(r"[A-Z]{2}", cleaned):
            raise serializers.ValidationError("country_code must be a 2-letter ISO code.")
        return cleaned

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        raw_slug = attrs.get("tenant_slug") or slugify(attrs["tenant_name"])
        if not raw_slug:
            raise serializers.ValidationError({"tenant_slug": "Could not derive a valid slug from tenant_name."})
        if Tenant.objects.filter(slug=raw_slug).exists():
            raise serializers.ValidationError({"tenant_slug": "This tenant slug is already taken."})

        base_host = getattr(settings, "BASE_SUBDOMAIN_HOST", "ece.local")
        subdomain = f"{raw_slug}.{base_host}".lower()
        if TenantDomain.objects.filter(domain=subdomain).exists():
            raise serializers.ValidationError({"tenant_slug": "This workspace subdomain is already taken."})

        attrs["resolved_slug"] = raw_slug
        attrs["resolved_subdomain"] = subdomain
        attrs["resolved_company_name"] = (attrs.get("company_name") or "").strip() or attrs["tenant_name"].strip()
        return attrs

    @transaction.atomic
    def create(self, validated_data: dict[str, Any]) -> dict[str, Any]:
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data["full_name"].strip(),
        )

        tenant = Tenant.objects.create(
            name=validated_data["tenant_name"].strip(),
            slug=validated_data["resolved_slug"],
            status=Tenant.Status.ACTIVE,
            country_code=validated_data["country_code"],
        )

        domain = TenantDomain.objects.create(
            tenant=tenant,
            domain=validated_data["resolved_subdomain"],
            domain_type=TenantDomain.DomainType.SUBDOMAIN,
            status=TenantDomain.Status.VERIFIED,
            is_primary=True,
            verified_at=timezone.now(),
        )

        company = Company.objects.create(
            tenant=tenant,
            name=validated_data["resolved_company_name"],
        )

        owner_role, _ = Role.objects.get_or_create(
            code="owner",
            defaults={"name": "Owner", "description": "Full tenant & company ownership"},
        )

        membership = Membership.objects.create(
            user=user,
            tenant=tenant,
            company=company,
            role=owner_role,
        )

        record_audit_event(
            action="auth.register",
            resource_type="tenant",
            resource_id=tenant.id,
            tenant_id=tenant.id,
            actor_user_id=user.id,
            metadata={"domain": domain.domain, "company_id": str(company.id)},
        )

        refresh = RefreshToken.for_user(user)
        return {
            "user": user,
            "tenant": tenant,
            "company": company,
            "domain": domain,
            "membership": membership,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        email = attrs["email"].strip().lower()
        user = authenticate(email=email, password=attrs["password"])
        if user is None or not user.is_active:
            raise serializers.ValidationError("Invalid email or password.")

        refresh = RefreshToken.for_user(user)
        memberships = (
            Membership.objects.filter(user=user, is_active=True)
            .select_related("tenant", "company", "role")
            .order_by("created_at")
        )
        return {
            "user": user,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "memberships": list(memberships),
        }
