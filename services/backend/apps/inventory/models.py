"""Inventory stock balance and movement ledger models."""

from django.db import models

from apps.core.models import TimestampedModel, UUIDModel


class StockBalance(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="stock_balances", db_column="tenant_id")
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="stock_balances", db_column="product_id")
    branch = models.ForeignKey("tenants.Branch", on_delete=models.CASCADE, null=True, blank=True, related_name="stock_balances", db_column="branch_id")
    quantity = models.DecimalField(max_digits=14, decimal_places=2, default=0)

    class Meta:
        db_table = "stock_balances"
        constraints = [
            models.UniqueConstraint(fields=["tenant", "product", "branch"], name="uq_stock_tenant_product_branch"),
        ]


class StockMovement(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="stock_movements", db_column="tenant_id")
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="stock_movements", db_column="product_id")
    branch = models.ForeignKey("tenants.Branch", on_delete=models.SET_NULL, null=True, blank=True, related_name="stock_movements", db_column="branch_id")
    movement_type = models.CharField(max_length=30)
    quantity_delta = models.DecimalField(max_digits=14, decimal_places=2)
    reference_type = models.CharField(max_length=40, blank=True, default="")
    reference_id = models.CharField(max_length=64, blank=True, default="")
    note = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        db_table = "stock_movements"
        ordering = ["-created_at"]
