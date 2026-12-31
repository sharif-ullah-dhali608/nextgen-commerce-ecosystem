"""Phase 1 Platform Core tests: atomic registration, login, /me, tenant scope & suspension guard."""

import uuid

from django.test import TestCase
from rest_framework.test import APIClient

from apps.audit.models import AuditEvent
from apps.identity.models import Membership, User
from apps.tenants.models import Company, Tenant, TenantDomain


class Phase1AuthAndTenantTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()

    def test_register_atomic_creates_user_tenant_company_domain_membership(self) -> None:
        response = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "founder@acme.com",
                "password": "StrongPassword123!",
                "full_name": "Acme Founder",
                "tenant_name": "Acme Commerce",
                "country_code": "US",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("access", data)
        self.assertIn("refresh", data)
        self.assertEqual(data["domain"], "acme-commerce.ece.local")
        self.assertEqual(len(data["memberships"]), 1)
        self.assertEqual(data["memberships"][0]["role_code"], "owner")

        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(Tenant.objects.count(), 1)
        self.assertEqual(Company.objects.count(), 1)
        self.assertEqual(TenantDomain.objects.count(), 1)
        self.assertEqual(Membership.objects.count(), 1)
        self.assertEqual(AuditEvent.objects.filter(action="auth.register").count(), 1)

    def test_login_and_me_with_tenant_header(self) -> None:
        reg = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "ops@globex.com",
                "password": "StrongPassword123!",
                "full_name": "Globex Ops",
                "tenant_name": "Globex",
            },
            format="json",
        ).json()
        tenant_id = reg["memberships"][0]["tenant_id"]

        login_res = self.client.post(
            "/api/v1/auth/login",
            {"email": "ops@globex.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, 200)
        access = login_res.json()["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}", HTTP_X_TENANT_ID=tenant_id)
        me_res = self.client.get("/api/v1/auth/me")
        self.assertEqual(me_res.status_code, 200)
        self.assertEqual(me_res.json()["active_tenant_id"], tenant_id)

    def test_suspended_tenant_rejected_with_error_envelope(self) -> None:
        reg = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "admin@suspended.com",
                "password": "StrongPassword123!",
                "full_name": "Suspended Admin",
                "tenant_name": "Suspended Co",
            },
            format="json",
        ).json()
        tenant_id = reg["memberships"][0]["tenant_id"]
        Tenant.objects.filter(id=tenant_id).update(status=Tenant.Status.SUSPENDED)

        # Clear cache so middleware reads updated status
        from django.core.cache import cache

        cache.clear()

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {reg['access']}",
            HTTP_X_TENANT_ID=tenant_id,
        )
        res = self.client.get("/api/v1/auth/me")
        self.assertEqual(res.status_code, 403)
        body = res.json()
        self.assertEqual(body["code"], "tenant_suspended")
        self.assertIn("trace_id", body)

    def test_invalid_tenant_header_returns_400_envelope(self) -> None:
        res = self.client.get("/api/v1/health/", HTTP_X_TENANT_ID="not-a-uuid")
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["code"], "invalid_tenant_header")

    def test_unknown_tenant_header_returns_404_envelope(self) -> None:
        res = self.client.get("/api/v1/health/", HTTP_X_TENANT_ID=str(uuid.uuid4()))
        self.assertEqual(res.status_code, 404)
        self.assertEqual(res.json()["code"], "tenant_not_found")
