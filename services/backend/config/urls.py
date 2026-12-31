"""Root URL configuration for NextGen Commerce Ecosystem (ECE)."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView


def health_check(_request):
    return JsonResponse({"status": "ok", "service": "ece-backend"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="health-check"),
    path("api/v1/auth/", include("apps.identity.urls")),
    path("api/v1/team/", include("apps.identity.team_urls")),
    path("api/v1/tenants/", include("apps.tenants.urls")),
    path("api/v1/catalog/", include("apps.catalog.urls")),
    path("api/v1/procurement/", include("apps.procurement.urls")),
    path("api/v1/platform/", include("apps.tenants.platform_urls")),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
