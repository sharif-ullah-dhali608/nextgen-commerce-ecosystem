"""Tenant-scoped DRF permissions enforcing X-Tenant-ID and active membership."""

from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.core.exceptions import DomainAPIException
from apps.identity.models import Membership


class TenantContextRequiredError(DomainAPIException):
    status_code = 400
    default_code = "tenant_context_required"
    default_detail = "X-Tenant-ID header or verified tenant host is required."


class TenantAccessDeniedError(DomainAPIException):
    status_code = 403
    default_code = "tenant_access_denied"
    default_detail = "You do not have an active membership for this tenant."


class HasActiveTenantMembership(BasePermission):
    """Requires an authenticated user with an active membership in request.tenant_id."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False

        tenant_id = getattr(request, "tenant_id", None)
        if not tenant_id:
            raise TenantContextRequiredError()

        is_member = Membership.objects.filter(
            user=request.user,
            tenant_id=tenant_id,
            is_active=True,
        ).exists()
        if not is_member:
            raise TenantAccessDeniedError()

        return True


class InsufficientRolePermissionError(DomainAPIException):
    status_code = 403
    default_code = "insufficient_role_permission"
    default_detail = "Owner or Admin role is required for this operation."


class HasTenantAdminRole(BasePermission):
    """Allows read to any active member; requires owner/admin role for write operations."""

    ADMIN_ROLES = ("owner", "admin")

    def has_permission(self, request: Request, view: APIView) -> bool:
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True

        tenant_id = getattr(request, "tenant_id", None)
        if not tenant_id:
            raise TenantContextRequiredError()

        has_admin = Membership.objects.filter(
            user=request.user,
            tenant_id=tenant_id,
            is_active=True,
            role__code__in=self.ADMIN_ROLES,
        ).exists()
        if not has_admin:
            raise InsufficientRolePermissionError()

        return True
