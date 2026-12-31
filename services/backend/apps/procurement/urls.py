"""Procurement URL routes under /api/v1/procurement/."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.procurement.views import PurchaseViewSet, SupplierViewSet

router = DefaultRouter(trailing_slash=False)
router.register("suppliers", SupplierViewSet, basename="procurement-suppliers")
router.register("purchases", PurchaseViewSet, basename="procurement-purchases")

urlpatterns = [
    path("", include(router.urls)),
]
