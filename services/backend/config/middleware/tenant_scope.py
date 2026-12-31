"""Validates X-Tenant-ID / host tenant, guards suspended tenants, and sets PostgreSQL RLS."""

from collections.abc import Callable
import uuid

from django.conf import settings
from django.core.cache import cache
from django.http import HttpRequest, HttpResponse

from apps.core.context import set_current_tenant_id
from apps.core.exceptions import error_json_response
from apps.core.rls import clear_tenant_rls, set_tenant_rls
from apps.tenants.models import Tenant


class TenantScopeMiddleware:
    CACHE_PREFIX = "tenant:meta:"
    HEADER_NAME = "HTTP_X_TENANT_ID"

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        header_tenant_id = request.META.get(self.HEADER_NAME, "").strip()
        host_tenant_id = getattr(request, "host_tenant_id", None)
        tenant_id = header_tenant_id or host_tenant_id

        request.tenant_id = None  # type: ignore[attr-defined]
        set_current_tenant_id(None)

        if tenant_id:
            try:
                normalized_id = str(uuid.UUID(str(tenant_id)))
            except ValueError:
                return error_json_response(
                    code="invalid_tenant_header",
                    message="X-Tenant-ID must be a valid UUID.",
                    http_status=400,
                )

            tenant_status = self._get_tenant_status(normalized_id)
            if tenant_status is None:
                return error_json_response(
                    code="tenant_not_found",
                    message="Tenant workspace not found.",
                    http_status=404,
                )
            if tenant_status != Tenant.Status.ACTIVE:
                return error_json_response(
                    code="tenant_suspended",
                    message=f"Tenant workspace is {tenant_status}.",
                    http_status=403,
                )

            request.tenant_id = normalized_id  # type: ignore[attr-defined]
            set_current_tenant_id(normalized_id)
            set_tenant_rls(normalized_id)

        try:
            return self.get_response(request)
        finally:
            set_current_tenant_id(None)
            clear_tenant_rls()

    def _get_tenant_status(self, tenant_id: str) -> str | None:
        cache_key = f"{self.CACHE_PREFIX}{tenant_id}"
        cached = cache.get(cache_key)
        if cached is not None:
            return cached if cached != "__missing__" else None

        row = Tenant.objects.filter(id=tenant_id).values("status").first()
        status_value = row["status"] if row else "__missing__"
        cache.set(cache_key, status_value, timeout=getattr(settings, "TENANT_CACHE_TTL", 300))
        return row["status"] if row else None
