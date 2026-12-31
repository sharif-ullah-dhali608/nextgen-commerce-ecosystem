"""Phase 2A tests: custom domain CRUD, DNS TXT verification, primary switch & tenant isolation."""

from types import SimpleNamespace
from unittest.mock import patch

import dns.exception
from django.test import TestCase
from rest_framework.test import APIClient

from apps.tenants.models import TenantDomain


class Phase2ADomainTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        reg_a = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-a@alpha.com",
                "password": "StrongPassword123!",
                "full_name": "Alpha Owner",
                "tenant_name": "Alpha Shop",
            },
            format="json",
        ).json()
        self.token_a = reg_a["access"]
        self.tenant_a = reg_a["memberships"][0]["tenant_id"]

        reg_b = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-b@beta.com",
                "password": "StrongPassword123!",
                "full_name": "Beta Owner",
                "tenant_name": "Beta Shop",
            },
            format="json",
        ).json()
        self.token_b = reg_b["access"]
        self.tenant_b = reg_b["memberships"][0]["tenant_id"]

    def test_requires_tenant_context_and_blocks_cross_tenant_access(self) -> None:
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token_a}")
        missing_res = self.client.get("/api/v1/tenants/domains")
        self.assertEqual(missing_res.status_code, 400)
        self.assertEqual(missing_res.json()["code"], "tenant_context_required")

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_b,
        )
        forbidden_res = self.client.get("/api/v1/tenants/domains")
        self.assertEqual(forbidden_res.status_code, 403)
        self.assertEqual(forbidden_res.json()["code"], "tenant_access_denied")

    def test_add_verify_and_set_primary_custom_domain(self) -> None:
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )

        # 1. List initial subdomain
        list_res = self.client.get("/api/v1/tenants/domains")
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.json()["domains"]), 1)
        self.assertTrue(list_res.json()["domains"][0]["is_primary"])

        # 2. Add custom domain
        create_res = self.client.post(
            "/api/v1/tenants/domains",
            {"domain": "shop.alpha-custom.com"},
            format="json",
        )
        self.assertEqual(create_res.status_code, 201)
        domain_data = create_res.json()
        domain_id = domain_data["id"]
        token = domain_data["verification_token"]
        self.assertEqual(domain_data["status"], "pending")
        self.assertEqual(domain_data["domain_type"], "custom")
        self.assertTrue(token.startswith("ece-verify-"))
        self.assertFalse(domain_data["is_primary"])

        # 3. Cannot set unverified domain as primary
        premature_primary = self.client.post(f"/api/v1/tenants/domains/{domain_id}/set-primary")
        self.assertEqual(premature_primary.status_code, 400)
        self.assertEqual(premature_primary.json()["code"], "domain_not_verified")

        # 4. Failed DNS lookup marks failed
        with patch("apps.tenants.services.dns.resolver.resolve", side_effect=dns.exception.Timeout()):
            fail_res = self.client.post(f"/api/v1/tenants/domains/{domain_id}/verify")
        self.assertEqual(fail_res.status_code, 400)
        self.assertEqual(fail_res.json()["code"], "dns_verification_failed")

        # 5. Successful DNS TXT verification
        mock_rdata = SimpleNamespace(strings=[token.encode("utf-8")])
        with patch("apps.tenants.services.dns.resolver.resolve", return_value=[mock_rdata]):
            verify_res = self.client.post(f"/api/v1/tenants/domains/{domain_id}/verify")
        self.assertEqual(verify_res.status_code, 200)
        self.assertEqual(verify_res.json()["status"], "verified")
        self.assertIsNotNone(verify_res.json()["verified_at"])

        # 6. Switch primary domain
        primary_res = self.client.post(f"/api/v1/tenants/domains/{domain_id}/set-primary")
        self.assertEqual(primary_res.status_code, 200)
        self.assertTrue(primary_res.json()["is_primary"])
        self.assertEqual(
            TenantDomain.objects.filter(tenant_id=self.tenant_a, is_primary=True).count(),
            1,
        )
