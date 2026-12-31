"""Core abstract base models and IdempotencyKey."""

import uuid

from django.db import models


class UUIDModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    class Meta:
        abstract = True


class TimestampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        abstract = True


class IdempotencyKey(models.Model):
    """Stores idempotent API responses scoped by (tenant_id, key)."""

    tenant = models.ForeignKey(
        "tenants.Tenant",
        on_delete=models.CASCADE,
        related_name="idempotency_keys",
        db_column="tenant_id",
    )
    key = models.CharField(max_length=128)
    endpoint = models.CharField(max_length=255)
    request_hash = models.CharField(max_length=64)
    response_status = models.PositiveSmallIntegerField()
    response_body = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "idempotency_keys"
        constraints = [
            models.UniqueConstraint(fields=["tenant", "key"], name="uq_idempotency_tenant_key"),
        ]
        indexes = [
            models.Index(fields=["tenant", "created_at"], name="idx_idempotency_tenant_created"),
        ]

    def __str__(self) -> str:
        return f"{self.tenant_id}:{self.key}"
