"""Tenant domain management views (list, add custom, verify DNS TXT, set primary)."""

import secrets
import uuid

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record_audit_event
from apps.core.exceptions import DomainAPIException
from apps.tenants.models import TenantDomain
from apps.tenants.permissions import HasActiveTenantMembership
from apps.tenants.serializers import CreateCustomDomainSerializer, TenantDomainSerializer
from apps.tenants.services import invalidate_domain_cache, verify_domain_txt_record


class DomainVerificationFailedError(DomainAPIException):
    status_code = 400
    default_code = "dns_verification_failed"
    default_detail = "DNS TXT verification record did not match."


class UnverifiedPrimaryDomainError(DomainAPIException):
    status_code = 400
    default_code = "domain_not_verified"
    default_detail = "Only verified domains can be set as primary."


class TenantDomainListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership]

    @extend_schema(responses={200: TenantDomainSerializer(many=True)}, summary="List tenant domains")
    def get(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        domains = TenantDomain.objects.filter(tenant_id=tenant_id).order_by("-is_primary", "-created_at")
        return Response(
            {"domains": TenantDomainSerializer(domains, many=True).data},
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        request=CreateCustomDomainSerializer,
        responses={201: TenantDomainSerializer},
        summary="Add a custom domain for the active tenant",
    )
    def post(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        serializer = CreateCustomDomainSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = f"ece-verify-{secrets.token_hex(16)}"
        domain_obj = TenantDomain.objects.create(
            tenant_id=tenant_id,
            domain=serializer.validated_data["domain"],
            domain_type=TenantDomain.DomainType.CUSTOM,
            verification_token=token,
            status=TenantDomain.Status.PENDING,
            is_primary=False,
        )

        record_audit_event(
            action="tenant.domain_added",
            resource_type="tenant_domain",
            resource_id=domain_obj.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"domain": domain_obj.domain},
        )

        return Response(
            TenantDomainSerializer(domain_obj).data,
            status=status.HTTP_201_CREATED,
        )


class TenantDomainVerifyView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership]

    @extend_schema(responses={200: TenantDomainSerializer}, summary="Verify custom domain via DNS TXT")
    def post(self, request: Request, domain_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        domain_obj = get_object_or_404(TenantDomain, id=domain_id, tenant_id=tenant_id)

        if domain_obj.status == TenantDomain.Status.VERIFIED:
            return Response(TenantDomainSerializer(domain_obj).data, status=status.HTTP_200_OK)

        verified, detail_msg = verify_domain_txt_record(domain_obj.domain, domain_obj.verification_token)
        if not verified:
            domain_obj.status = TenantDomain.Status.FAILED
            domain_obj.save(update_fields=["status"])
            raise DomainVerificationFailedError(
                message="DNS TXT verification failed.",
                details={"domain": domain_obj.domain, "reason": detail_msg},
            )

        domain_obj.status = TenantDomain.Status.VERIFIED
        domain_obj.verified_at = timezone.now()
        domain_obj.save(update_fields=["status", "verified_at"])
        invalidate_domain_cache(domain_obj.domain)

        record_audit_event(
            action="tenant.domain_verified",
            resource_type="tenant_domain",
            resource_id=domain_obj.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"domain": domain_obj.domain},
        )

        return Response(TenantDomainSerializer(domain_obj).data, status=status.HTTP_200_OK)


class TenantDomainSetPrimaryView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership]

    @extend_schema(responses={200: TenantDomainSerializer}, summary="Switch primary domain for active tenant")
    def post(self, request: Request, domain_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        domain_obj = get_object_or_404(TenantDomain, id=domain_id, tenant_id=tenant_id)

        if domain_obj.status != TenantDomain.Status.VERIFIED:
            raise UnverifiedPrimaryDomainError()

        with transaction.atomic():
            TenantDomain.objects.filter(tenant_id=tenant_id, is_primary=True).update(is_primary=False)
            domain_obj.is_primary = True
            domain_obj.save(update_fields=["is_primary"])

        invalidate_domain_cache(domain_obj.domain)

        record_audit_event(
            action="tenant.primary_domain_changed",
            resource_type="tenant_domain",
            resource_id=domain_obj.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"domain": domain_obj.domain},
        )

        return Response(TenantDomainSerializer(domain_obj).data, status=status.HTTP_200_OK)
