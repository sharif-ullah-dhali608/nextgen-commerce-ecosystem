"""Platform Owner / Super Admin views (strictly separated from tenant-scoped routes)."""

import uuid

from django.core.cache import cache
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.models import AuditEvent
from apps.audit.services import record_audit_event
from apps.core.exceptions import DomainAPIException
from apps.tenants.models import Tenant, TenantDomain
from apps.tenants.services import invalidate_domain_cache, verify_domain_txt_record


class PlatformSuperAdminRequiredError(DomainAPIException):
    status_code = 403
    default_code = "platform_superadmin_required"
    default_detail = "Platform Super Admin privileges are required."


class IsPlatformSuperAdmin(permissions.BasePermission):
    """Requires an authenticated global superuser; rejects regular tenant JWTs with 403."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        if not getattr(request.user, "is_superuser", False):
            raise PlatformSuperAdminRequiredError()
        return True


class PlatformTenantListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsPlatformSuperAdmin]

    def get(self, request: Request) -> Response:
        qs = Tenant.objects.annotate(
            companies_count=Count("companies", distinct=True),
            branches_count=Count("branches", distinct=True),
            members_count=Count("memberships", distinct=True),
            domains_count=Count("domains", distinct=True),
        ).order_by("-created_at")

        search = str(request.query_params.get("search", "")).strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(slug__icontains=search))

        status_filter = str(request.query_params.get("status", "")).strip().lower()
        if status_filter in (Tenant.Status.ACTIVE, Tenant.Status.SUSPENDED, Tenant.Status.ARCHIVED):
            qs = qs.filter(status=status_filter)

        tenants = [
            {
                "id": str(t.id),
                "name": t.name,
                "slug": t.slug,
                "status": t.status,
                "country_code": t.country_code,
                "created_at": t.created_at.isoformat(),
                "companies_count": t.companies_count,
                "branches_count": t.branches_count,
                "members_count": t.members_count,
                "domains_count": t.domains_count,
            }
            for t in qs
        ]
        return Response({"tenants": tenants}, status=status.HTTP_200_OK)


class PlatformTenantStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsPlatformSuperAdmin]

    def post(self, request: Request, tenant_id: uuid.UUID) -> Response:
        tenant = get_object_or_404(Tenant, id=tenant_id)
        new_status = str(request.data.get("status", "")).strip().lower()
        reason = str(request.data.get("reason", "")).strip()

        valid_statuses = (Tenant.Status.ACTIVE, Tenant.Status.SUSPENDED, Tenant.Status.ARCHIVED)
        if new_status not in valid_statuses:
            raise DomainAPIException(
                message="Invalid status. Must be active, suspended, or archived.",
                code="invalid_tenant_status",
            )
        if not reason:
            raise DomainAPIException(
                message="A reason is required for tenant status transitions.",
                code="reason_required",
            )

        previous_status = tenant.status
        tenant.status = new_status
        tenant.save(update_fields=["status"])
        cache.delete(f"tenant:meta:{tenant.id}")

        record_audit_event(
            action="platform.tenant_status_changed",
            resource_type="tenant",
            resource_id=tenant.id,
            tenant_id=tenant.id,
            actor_user_id=request.user.id,
            metadata={
                "previous_status": previous_status,
                "new_status": new_status,
                "reason": reason,
            },
        )

        return Response(
            {
                "id": str(tenant.id),
                "name": tenant.name,
                "slug": tenant.slug,
                "status": tenant.status,
                "previous_status": previous_status,
                "reason": reason,
            },
            status=status.HTTP_200_OK,
        )


class PlatformDomainListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsPlatformSuperAdmin]

    def get(self, request: Request) -> Response:
        qs = TenantDomain.objects.select_related("tenant").order_by("-created_at")
        status_filter = str(request.query_params.get("status", "")).strip().lower()
        if status_filter in (TenantDomain.Status.PENDING, TenantDomain.Status.VERIFIED, TenantDomain.Status.FAILED):
            qs = qs.filter(status=status_filter)

        domains = [
            {
                "id": str(d.id),
                "tenant_id": str(d.tenant_id),
                "tenant_name": d.tenant.name,
                "tenant_slug": d.tenant.slug,
                "domain": d.domain,
                "domain_type": d.domain_type,
                "status": d.status,
                "is_primary": d.is_primary,
                "verified_at": d.verified_at.isoformat() if d.verified_at else None,
                "created_at": d.created_at.isoformat(),
            }
            for d in qs
        ]
        return Response({"domains": domains}, status=status.HTTP_200_OK)


class PlatformDomainRecheckView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsPlatformSuperAdmin]

    def post(self, request: Request, domain_id: uuid.UUID) -> Response:
        domain_obj = get_object_or_404(TenantDomain.objects.select_related("tenant"), id=domain_id)
        verified, reason = verify_domain_txt_record(domain_obj.domain, domain_obj.verification_token)

        domain_obj.status = TenantDomain.Status.VERIFIED if verified else TenantDomain.Status.FAILED
        if verified:
            domain_obj.verified_at = timezone.now()
            domain_obj.save(update_fields=["status", "verified_at"])
        else:
            domain_obj.save(update_fields=["status"])

        invalidate_domain_cache(domain_obj.domain)

        record_audit_event(
            action="platform.domain_rechecked",
            resource_type="tenant_domain",
            resource_id=domain_obj.id,
            tenant_id=domain_obj.tenant_id,
            actor_user_id=request.user.id,
            metadata={"domain": domain_obj.domain, "status": domain_obj.status, "reason": reason},
        )

        return Response(
            {
                "id": str(domain_obj.id),
                "domain": domain_obj.domain,
                "status": domain_obj.status,
                "reason": reason,
                "verified_at": domain_obj.verified_at.isoformat() if domain_obj.verified_at else None,
            },
            status=status.HTTP_200_OK,
        )


class PlatformAuditEventListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsPlatformSuperAdmin]

    def get(self, request: Request) -> Response:
        qs = AuditEvent.objects.select_related("tenant").order_by("-created_at")

        tenant_id = str(request.query_params.get("tenant_id", "")).strip()
        if tenant_id:
            qs = qs.filter(tenant_id=tenant_id)

        actor = str(request.query_params.get("actor", "")).strip()
        if actor:
            qs = qs.filter(actor_user_id=actor)

        action = str(request.query_params.get("action", "")).strip()
        if action:
            qs = qs.filter(action__icontains=action)

        date_from = str(request.query_params.get("date_from", "")).strip()
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)

        date_to = str(request.query_params.get("date_to", "")).strip()
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)

        events = [
            {
                "id": str(e.id),
                "tenant_id": str(e.tenant_id) if e.tenant_id else None,
                "tenant_name": e.tenant.name if e.tenant else None,
                "actor_user_id": str(e.actor_user_id) if e.actor_user_id else None,
                "action": e.action,
                "resource_type": e.resource_type,
                "resource_id": e.resource_id,
                "metadata": e.metadata,
                "trace_id": e.trace_id,
                "created_at": e.created_at.isoformat(),
            }
            for e in qs[:200]
        ]
        return Response({"audit_events": events}, status=status.HTTP_200_OK)
