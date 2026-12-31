"""Tenant, TenantDomain, and Company models."""

import secrets

from django.db import models

from apps.core.models import TimestampedModel, UUIDModel


class Tenant(UUIDModel, TimestampedModel):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"
        ARCHIVED = "archived", "Archived"

    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=100, unique=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    country_code = models.CharField(max_length=2, default="US")

    class Meta:
        db_table = "tenants"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.name} ({self.slug})"


class TenantDomain(UUIDModel, TimestampedModel):
    class DomainType(models.TextChoices):
        SUBDOMAIN = "subdomain", "Subdomain"
        CUSTOM = "custom", "Custom"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        VERIFIED = "verified", "Verified"
        FAILED = "failed", "Failed"

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="domains", db_column="tenant_id")
    domain = models.CharField(max_length=255, unique=True)
    domain_type = models.CharField(max_length=20, choices=DomainType.choices, default=DomainType.SUBDOMAIN)
    verification_token = models.CharField(max_length=64, default=secrets.token_hex)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.VERIFIED, db_index=True)
    is_primary = models.BooleanField(default=False)
    verified_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "tenant_domains"
        indexes = [
            models.Index(fields=["tenant", "is_primary"], name="idx_domain_tenant_primary"),
        ]

    def __str__(self) -> str:
        return self.domain


class Company(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="companies", db_column="tenant_id")
    name = models.CharField(max_length=150)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "companies"
        verbose_name_plural = "companies"
        indexes = [
            models.Index(fields=["tenant", "created_at"], name="idx_company_tenant_created"),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.tenant_id})"


class Branch(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="branches", db_column="tenant_id")
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="branches", db_column="company_id")
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=40, blank=True, default="")
    address = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)
    # Store / Branch Operational Fields
    business_type = models.CharField(max_length=50, blank=True, default="retail")
    official_email = models.EmailField(blank=True, default="")
    phone_code = models.CharField(max_length=10, blank=True, default="+880")
    phone_number = models.CharField(max_length=30, blank=True, default="")
    city_zip_code = models.CharField(max_length=60, blank=True, default="")
    vat_bin_number = models.CharField(max_length=60, blank=True, default="")
    timezone = models.CharField(max_length=60, blank=True, default="Asia/Dhaka (GMT+6)")
    default_currency_id = models.UUIDField(null=True, blank=True)
    max_line_discount_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    max_invoice_discount_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    manager_approval_pct = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    negative_stock_policy = models.CharField(max_length=30, blank=True, default="strict")
    low_stock_alert = models.PositiveIntegerField(default=5)
    daily_sales_target = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    opening_time = models.CharField(max_length=10, blank=True, default="09:00")
    closing_time = models.CharField(max_length=10, blank=True, default="21:00")
    allow_manual_price = models.BooleanField(default=False)
    allow_backdated_sales = models.BooleanField(default=False)

    class Meta:
        db_table = "branches"
        verbose_name_plural = "branches"
        indexes = [
            models.Index(fields=["tenant", "company"], name="idx_branch_tenant_company"),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.company_id})"


class Warehouse(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE, related_name="warehouses", db_column="tenant_id")
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="warehouses", db_column="company_id")
    branch = models.ForeignKey(
        Branch,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="warehouses",
        db_column="branch_id",
    )
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=40, blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "warehouses"
        indexes = [
            models.Index(fields=["tenant", "company"], name="idx_warehouse_tenant_company"),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.company_id})"
