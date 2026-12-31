"""Procurement models: Supplier, Purchase, PurchaseItem."""

from django.db import models

from apps.core.models import TimestampedModel, UUIDModel


class Supplier(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="suppliers", db_column="tenant_id")
    name = models.CharField(max_length=150)
    email = models.EmailField(blank=True, default="")
    phone = models.CharField(max_length=40, blank=True, default="")
    address = models.CharField(max_length=255, blank=True, default="")
    status = models.BooleanField(default=True)

    class Meta:
        db_table = "suppliers"
        ordering = ["name"]


class Purchase(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="purchases", db_column="tenant_id")
    branch = models.ForeignKey("tenants.Branch", on_delete=models.SET_NULL, null=True, blank=True, related_name="purchases", db_column="branch_id")
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name="purchases", db_column="supplier_id")
    purchase_date = models.DateField()
    reference_no = models.CharField(max_length=80)
    note_remarks = models.TextField(blank=True, default="")
    attachments = models.JSONField(default=list, blank=True)
    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    order_tax_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    shipping_charge = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    payable_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    payment_method = models.CharField(max_length=50, default="cash")
    amount_paid = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    due_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    change_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    status = models.CharField(max_length=30, default="confirmed")

    class Meta:
        db_table = "purchases"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "reference_no"], name="uq_purchase_tenant_ref"),
        ]


class PurchaseItem(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="purchase_items", db_column="tenant_id")
    purchase = models.ForeignKey(Purchase, on_delete=models.CASCADE, related_name="items", db_column="purchase_id")
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT, related_name="purchase_items", db_column="product_id")
    qty = models.DecimalField(max_digits=14, decimal_places=2)
    cost = models.DecimalField(max_digits=14, decimal_places=2)
    sell_price = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=14, decimal_places=2)

    class Meta:
        db_table = "purchase_items"
