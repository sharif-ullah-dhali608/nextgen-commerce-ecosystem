"""Strict cross-tenant isolation tests for Phase 2B (Org, Team, Roles & RLS)."""

from django.test import TestCase
from rest_framework.test import APIClient


class StrictTenantIsolationTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        reg_a = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-a@iso-alpha.com",
                "password": "StrongPassword123!",
                "full_name": "Alpha Owner",
                "tenant_name": "Iso Alpha",
            },
            format="json",
        ).json()
        self.token_a = reg_a["access"]
        self.tenant_a = reg_a["memberships"][0]["tenant_id"]
        self.company_a = reg_a["memberships"][0]["company_id"]
        self.member_a = reg_a["memberships"][0]["id"]

        reg_b = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-b@iso-beta.com",
                "password": "StrongPassword123!",
                "full_name": "Beta Owner",
                "tenant_name": "Iso Beta",
            },
            format="json",
        ).json()
        self.token_b = reg_b["access"]
        self.tenant_b = reg_b["memberships"][0]["tenant_id"]
        self.company_b = reg_b["memberships"][0]["company_id"]
        self.member_b = reg_b["memberships"][0]["id"]

    def test_custom_role_isolation_and_per_tenant_slug_uniqueness(self) -> None:
        # Tenant A creates custom role "senior-salesman"
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )
        res_a = self.client.post(
            "/api/v1/team/roles",
            {"name": "Senior Salesman", "code": "senior-salesman"},
            format="json",
        )
        self.assertEqual(res_a.status_code, 201)
        role_a_id = res_a.json()["id"]

        # Tenant B cannot see Tenant A's custom role
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_b}",
            HTTP_X_TENANT_ID=self.tenant_b,
        )
        list_b = self.client.get("/api/v1/team/roles")
        self.assertEqual(list_b.status_code, 200)
        codes_b = [r["code"] for r in list_b.json()["roles"]]
        self.assertNotIn("senior-salesman", codes_b)

        # Tenant B cannot delete Tenant A's custom role
        del_b = self.client.delete(f"/api/v1/team/roles/{role_a_id}")
        self.assertEqual(del_b.status_code, 404)

        # Tenant B CAN create its own "senior-salesman" (composite unique per tenant)
        res_b = self.client.post(
            "/api/v1/team/roles",
            {"name": "Senior Salesman", "code": "senior-salesman"},
            format="json",
        )
        self.assertEqual(res_b.status_code, 201)

    def test_cross_tenant_url_and_spoofed_header_blocked(self) -> None:
        # Tenant B creates branch & warehouse
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_b}",
            HTTP_X_TENANT_ID=self.tenant_b,
        )
        branch_b = self.client.post(
            "/api/v1/tenants/branches",
            {"company": self.company_b, "name": "Beta Branch"},
            format="json",
        ).json()["id"]
        wh_b = self.client.post(
            "/api/v1/tenants/warehouses",
            {"company": self.company_b, "branch": branch_b, "name": "Beta WH"},
            format="json",
        ).json()["id"]
        inv_b = self.client.post(
            "/api/v1/team/invitations",
            {"email": "staff@iso-beta.com", "company_id": self.company_b, "role_code": "staff"},
            format="json",
        ).json()["id"]

        # Tenant A spoofs X-Tenant-ID = tenant_b -> 403
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_b,
        )
        self.assertEqual(self.client.get("/api/v1/tenants/companies").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/team/members").status_code, 403)

        # Tenant A uses its own X-Tenant-ID but passes Tenant B's UUIDs in URL -> 404
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )
        self.assertEqual(
            self.client.patch(f"/api/v1/tenants/companies/{self.company_b}", {"name": "Hacked"}, format="json").status_code,
            404,
        )
        self.assertEqual(self.client.delete(f"/api/v1/tenants/branches/{branch_b}").status_code, 404)
        self.assertEqual(self.client.delete(f"/api/v1/tenants/warehouses/{wh_b}").status_code, 404)
        self.assertEqual(
            self.client.patch(f"/api/v1/team/members/{self.member_b}", {"is_active": False}, format="json").status_code,
            404,
        )
        self.assertEqual(self.client.post(f"/api/v1/team/invitations/{inv_b}/revoke").status_code, 404)
