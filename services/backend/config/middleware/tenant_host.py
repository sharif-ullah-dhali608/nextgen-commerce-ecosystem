"""Resolves tenant_id from the Host header via Redis cache -> TenantDomain."""

from collections.abc import Callable

from django.conf import settings
from django.core.cache import cache
from django.http import HttpRequest, HttpResponse

from apps.tenants.models import TenantDomain


class TenantHostMiddleware:
    CACHE_PREFIX = "tenant:domain:"

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        request.host_tenant_id = None  # type: ignore[attr-defined]
        raw_host = request.get_host().split(":")[0].lower().strip()
        if raw_host and raw_host not in ("localhost", "127.0.0.1"):
            cache_key = f"{self.CACHE_PREFIX}{raw_host}"
            cached_tenant_id = cache.get(cache_key)
            if cached_tenant_id is not None:
                request.host_tenant_id = cached_tenant_id or None  # type: ignore[attr-defined]
            else:
                domain_obj = (
                    TenantDomain.objects.filter(domain=raw_host, status=TenantDomain.Status.VERIFIED)
                    .values("tenant_id")
                    .first()
                )
                resolved = str(domain_obj["tenant_id"]) if domain_obj else ""
                cache.set(cache_key, resolved, timeout=getattr(settings, "TENANT_CACHE_TTL", 300))
                request.host_tenant_id = resolved or None  # type: ignore[attr-defined]

        return self.get_response(request)
