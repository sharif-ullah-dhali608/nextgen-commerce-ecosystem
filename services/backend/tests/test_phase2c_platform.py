"""Phase 2C tests: Platform Owner / Super Admin panel, 403 guard for tenant JWTs, and audit logging."""

from types import SimpleNamespace
from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit.models import AuditEvent
from apps.identity.models import User


class Phase2CPlatformAdminTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        reg = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "tenant-owner@shop.com",
                "password": "StrongPassword123!",
                "full_name": "Tenant Owner",
                "tenant_name": "Shop One",
            },
            format="json",
        ).json()
        self.tenant_token = reg["access"]
        self.tenant_id = reg["memberships"][0]["tenant_id"]

        self.superuser = User.objects.create_superuser(
            email="superadmin@ece.platform",
            password="SuperSecretPassword123!",
            full_name="ECE Super Admin",
        )
        self.super_token = str(RefreshToken.for_user(self.superuser).access_token)

    def test_regular_tenant_owner_rejected_with_403_on_platform_routes(self) -> None:
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.tenant_token}")

        res_tenants = self.client.get("/api/v1/platform/tenants/")
        self.assertEqual(res_tenants.status_code, 403)
        self.assertEqual(res_tenants.json()["code"], "platform_superadmin_required")

        res_status = self.client.post(
            f"/api/v1/platform/tenants/{self.tenant_id}/status/",
            {"status": "suspended", "reason": "Unauthorized attempt"},
            format="json",
        )
        self.assertEqual(res_status.status_code, 403)

        self.assertEqual(self.client.get("/api/v1/platform/domains/").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/platform/audit-events/").status_code, 403)

    def test_superadmin_can_list_tenants_change_status_recheck_domain_and_view_audit(self) -> None:
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.super_token}")

        # 1. List tenants with counts
        list_res = self.client.get("/api/v1/platform/tenants/?search=Shop")
        self.assertEqual(list_res.status_code, 200)
        tenants = list_res.json()["tenants"]
        self.assertEqual(len(tenants), 1)
        self.assertEqual(tenants[0]["companies_count"], 1)
        self.assertEqual(tenants[0]["members_count"], 1)
        self.assertEqual(tenants[0]["domains_count"], 1)

        # 2. Suspend tenant with reason + audit_events
        status_res = self.client.post(
            f"/api/v1/platform/tenants/{self.tenant_id}/status/",
            {"status": "suspended", "reason": "Billing overdue"},
            format="json",
        )
        self.assertEqual(status_res.status_code, 200)
        self.assertEqual(status_res.json()["status"], "suspended")
        self.assertTrue(
            AuditEvent.objects.filter(
                action="platform.tenant_status_changed",
                tenant_id=self.tenant_id,
            ).exists()
        )

        # 3. List & recheck domain
        domains_res = self.client.get("/api/v1/platform/domains/")
        self.assertEqual(domains_res.status_code, 200)
        domain_id = domains_res.json()["domains"][0]["id"]

        with patch(
            "apps.tenants.services.dns.resolver.resolve",
            return_value=[SimpleNamespace(strings=[b"ece-verify-mock"])],
        ):
            recheck_res = self.client.post(f"/api/v1/platform/domains/{domain_id}/recheck/")
        self.assertEqual(recheck_res.status_code, 200)

        # 4. Audit events filter
        audit_res = self.client.get(
            f"/api/v1/platform/audit-events/?tenant_id={self.tenant_id}&action=platform.tenant_status_changed"
        )
        self.assertEqual(audit_res.status_code, 200)
        self.assertGreaterEqual(len(audit_res.json()["audit_events"]), 1)
