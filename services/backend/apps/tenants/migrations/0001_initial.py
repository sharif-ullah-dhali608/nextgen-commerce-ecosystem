import secrets
import uuid

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Tenant",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("name", models.CharField(max_length=150)),
                ("slug", models.SlugField(max_length=100, unique=True)),
                (
                    "status",
                    models.CharField(
                        choices=[("active", "Active"), ("suspended", "Suspended"), ("archived", "Archived")],
                        db_index=True,
                        default="active",
                        max_length=20,
                    ),
                ),
                ("country_code", models.CharField(default="US", max_length=2)),
            ],
            options={"db_table": "tenants", "ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="Company",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("name", models.CharField(max_length=150)),
                (
                    "tenant",
                    models.ForeignKey(
                        db_column="tenant_id",
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="companies",
                        to="tenants.tenant",
                    ),
                ),
            ],
            options={
                "db_table": "companies",
                "verbose_name_plural": "companies",
                "indexes": [models.Index(fields=["tenant", "created_at"], name="idx_company_tenant_created")],
            },
        ),
        migrations.CreateModel(
            name="TenantDomain",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("domain", models.CharField(max_length=255, unique=True)),
                (
                    "domain_type",
                    models.CharField(
                        choices=[("subdomain", "Subdomain"), ("custom", "Custom")],
                        default="subdomain",
                        max_length=20,
                    ),
                ),
                ("verification_token", models.CharField(default=secrets.token_hex, max_length=64)),
                (
                    "status",
                    models.CharField(
                        choices=[("pending", "Pending"), ("verified", "Verified"), ("failed", "Failed")],
                        db_index=True,
                        default="verified",
                        max_length=20,
                    ),
                ),
                ("is_primary", models.BooleanField(default=False)),
                ("verified_at", models.DateTimeField(blank=True, null=True)),
                (
                    "tenant",
                    models.ForeignKey(
                        db_column="tenant_id",
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="domains",
                        to="tenants.tenant",
                    ),
                ),
            ],
            options={
                "db_table": "tenant_domains",
                "indexes": [models.Index(fields=["tenant", "is_primary"], name="idx_domain_tenant_primary")],
            },
        ),
    ]
