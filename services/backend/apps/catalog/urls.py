"""Catalog & Settings URL routes under /api/v1/catalog/."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.catalog.views import (
    BrandViewSet,
    CatalogImageUploadView,
    CategoryViewSet,
    CurrencyViewSet,
    ProductViewSet,
    StorageBoxViewSet,
    TaxRateViewSet,
    UnitViewSet,
)

router = DefaultRouter(trailing_slash=False)
router.register("currencies", CurrencyViewSet, basename="catalog-currencies")
router.register("tax-rates", TaxRateViewSet, basename="catalog-tax-rates")
router.register("categories", CategoryViewSet, basename="catalog-categories")
router.register("brands", BrandViewSet, basename="catalog-brands")
router.register("units", UnitViewSet, basename="catalog-units")
router.register("boxes", StorageBoxViewSet, basename="catalog-boxes")
router.register("products", ProductViewSet, basename="catalog-products")

urlpatterns = [
    path("upload-image", CatalogImageUploadView.as_view(), name="catalog-upload-image"),
    path("", include(router.urls)),
]
