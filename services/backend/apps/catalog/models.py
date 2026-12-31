"""Catalog domain models: Currency, TaxRate, Category, Brand, Unit, StorageBox, Product, ProductImage."""

from django.db import models

from apps.core.models import TimestampedModel, UUIDModel


class Currency(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="currencies", db_column="tenant_id")
    name = models.CharField(max_length=120)
    code = models.CharField(max_length=12)
    symbol_left = models.CharField(max_length=12, blank=True, default="")
    symbol_right = models.CharField(max_length=12, blank=True, default="")
    decimal_place = models.PositiveSmallIntegerField(default=2)
    active_branches = models.ManyToManyField("tenants.Branch", related_name="currencies", blank=True)
    status = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "currencies"
        ordering = ["sort_order", "name"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "code"], name="uq_currency_tenant_code"),
        ]


class TaxRate(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="tax_rates", db_column="tenant_id")
    name = models.CharField(max_length=120)
    code_name = models.CharField(max_length=40)
    rate_percent = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    available_branches = models.ManyToManyField("tenants.Branch", related_name="tax_rates", blank=True)
    status = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "tax_rates"
        ordering = ["sort_order", "name"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "code_name"], name="uq_tax_rate_tenant_code"),
        ]


class Category(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="categories", db_column="tenant_id")
    thumbnail = models.TextField(blank=True, default="")
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=60)
    slug = models.SlugField(max_length=160)
    parent_category = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="children",
        db_column="parent_category_id",
    )
    details = models.TextField(blank=True, default="")
    available_branches = models.ManyToManyField("tenants.Branch", related_name="categories", blank=True)
    status = models.BooleanField(default=True)
    visibility_on_pos = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "categories"
        ordering = ["sort_order", "name"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "code"], name="uq_category_tenant_code"),
            models.UniqueConstraint(fields=["tenant", "slug"], name="uq_category_tenant_slug"),
        ]


class Brand(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="brands", db_column="tenant_id")
    thumbnail = models.TextField(blank=True, default="")
    name = models.CharField(max_length=150)
    code_name = models.CharField(max_length=60)
    details = models.TextField(blank=True, default="")
    status = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "brands"
        ordering = ["sort_order", "name"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "code_name"], name="uq_brand_tenant_code"),
        ]


class Unit(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="units", db_column="tenant_id")
    name = models.CharField(max_length=80)
    short_name = models.CharField(max_length=20)
    status = models.BooleanField(default=True)

    class Meta:
        db_table = "units"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "short_name"], name="uq_unit_tenant_short"),
        ]


class StorageBox(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="storage_boxes", db_column="tenant_id")
    name = models.CharField(max_length=150)
    code_name = models.CharField(max_length=60)
    barcode_id = models.CharField(max_length=80)
    shelf_rack_number = models.CharField(max_length=80)
    storage_type = models.CharField(max_length=40, default="bin")
    max_capacity_qty = models.PositiveIntegerField(default=100)
    details = models.TextField(blank=True, default="")
    active_branches = models.ManyToManyField("tenants.Branch", related_name="storage_boxes", blank=True)
    status = models.BooleanField(default=True)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "storage_boxes"
        ordering = ["sort_order", "name"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "code_name"], name="uq_box_tenant_code"),
        ]


class Product(UUIDModel, TimestampedModel):
    class TaxMethod(models.TextChoices):
        EXCLUSIVE = "exclusive", "Exclusive"
        INCLUSIVE = "inclusive", "Inclusive"

    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="products", db_column="tenant_id")
    name = models.CharField(max_length=200)
    product_code = models.CharField(max_length=80)
    barcode_symbology = models.CharField(max_length=50, default="Code 128 (Standard)")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products", db_column="category_id")
    brand = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, blank=True, related_name="products", db_column="brand_id")
    unit = models.ForeignKey(Unit, on_delete=models.PROTECT, related_name="products", db_column="unit_id")
    box_shelf = models.ForeignKey(StorageBox, on_delete=models.SET_NULL, null=True, blank=True, related_name="products", db_column="box_shelf_id")
    currency = models.ForeignKey(Currency, on_delete=models.SET_NULL, null=True, blank=True, related_name="products", db_column="currency_id")
    purchase_price = models.DecimalField(max_digits=14, decimal_places=2)
    profit_percent = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    selling_price = models.DecimalField(max_digits=14, decimal_places=2)
    wholesale_price = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    tax_rate = models.ForeignKey(TaxRate, on_delete=models.SET_NULL, null=True, blank=True, related_name="products", db_column="tax_rate_id")
    tax_method = models.CharField(max_length=20, choices=TaxMethod.choices, default=TaxMethod.EXCLUSIVE)
    opening_stock = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    current_stock = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    alert_quantity = models.DecimalField(max_digits=14, decimal_places=2, default=5)
    expire_date = models.DateField(null=True, blank=True)
    sort_order = models.IntegerField(default=0)
    status = models.BooleanField(default=True)
    description = models.TextField(blank=True, default="")
    thumbnail = models.TextField(blank=True, default="")
    available_branches = models.ManyToManyField("tenants.Branch", related_name="products", blank=True)

    class Meta:
        db_table = "products"
        ordering = ["sort_order", "-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "product_code"], name="uq_product_tenant_code"),
        ]


class ProductImage(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="product_images", db_column="tenant_id")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="gallery", db_column="product_id")
    image_data = models.TextField()
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "product_images"
        ordering = ["sort_order", "created_at"]
