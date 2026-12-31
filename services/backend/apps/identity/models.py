"""Global User (no tenant_id), Role, and Membership models."""

from typing import Any
import uuid

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models

from apps.core.models import TimestampedModel, UUIDModel


class UserManager(BaseUserManager["User"]):
    def create_user(self, email: str, password: str | None = None, **extra_fields: Any) -> "User":
        if not email:
            raise ValueError("Email is required.")
        normalized_email = self.normalize_email(email).lower()
        user = self.model(email=normalized_email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str, **extra_fields: Any) -> "User":
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        return self.create_user(email=email, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Global identity table — intentionally has NO tenant_id column."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, max_length=255)
    full_name = models.CharField(max_length=150)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        db_table = "users"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return self.email


class Role(UUIDModel, TimestampedModel):
    tenant = models.ForeignKey(
        "tenants.Tenant",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="roles",
        db_column="tenant_id",
    )
    code = models.CharField(max_length=50)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, default="")

    class Meta:
        db_table = "roles"
        ordering = ["code"]
        constraints = [
            models.UniqueConstraint(fields=["tenant", "code"], name="uq_role_tenant_code"),
        ]
        indexes = [
            models.Index(fields=["tenant", "code"], name="idx_role_tenant_code"),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.code})"


class Membership(UUIDModel, TimestampedModel):
    """Links a global user to a tenant + company with a specific role."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memberships", db_column="user_id")
    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="memberships", db_column="tenant_id")
    company = models.ForeignKey(
        "tenants.Company",
        on_delete=models.CASCADE,
        related_name="memberships",
        db_column="company_id",
    )
    role = models.ForeignKey(Role, on_delete=models.PROTECT, related_name="memberships", db_column="role_id")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "memberships"
        constraints = [
            models.UniqueConstraint(fields=["user", "tenant", "company"], name="uq_membership_user_tenant_company"),
        ]
        indexes = [
            models.Index(fields=["tenant", "user"], name="idx_membership_tenant_user"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} -> {self.tenant_id}/{self.company_id} ({self.role.code})"


class StaffInvitation(UUIDModel, TimestampedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ACCEPTED = "accepted", "Accepted"
        REVOKED = "revoked", "Revoked"

    tenant = models.ForeignKey("tenants.Tenant", on_delete=models.CASCADE, related_name="invitations", db_column="tenant_id")
    company = models.ForeignKey(
        "tenants.Company",
        on_delete=models.CASCADE,
        related_name="invitations",
        db_column="company_id",
    )
    role = models.ForeignKey(Role, on_delete=models.PROTECT, related_name="invitations", db_column="role_id")
    email = models.EmailField(max_length=255, db_index=True)
    invited_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sent_invitations",
        db_column="invited_by_id",
    )
    token = models.CharField(max_length=64, unique=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    accepted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "staff_invitations"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["tenant", "email", "status"], name="idx_invite_tenant_email_status"),
        ]

    def __str__(self) -> str:
        return f"{self.email} -> {self.tenant_id} ({self.status})"
