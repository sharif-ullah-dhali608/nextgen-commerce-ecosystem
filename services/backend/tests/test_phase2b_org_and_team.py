"""Phase 2B tests: Organization (Companies, Branches, Warehouses), Team Invites, RBAC & Tenant Isolation."""

from django.test import TestCase
from rest_framework.test import APIClient

from apps.audit.models import AuditEvent


class Phase2BOrgAndTeamTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        reg_a = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-a@orgalpha.com",
                "password": "StrongPassword123!",
                "full_name": "Alpha Owner",
                "tenant_name": "Alpha Org",
            },
            format="json",
        ).json()
        self.token_a = reg_a["access"]
        self.tenant_a = reg_a["memberships"][0]["tenant_id"]
        self.company_a = reg_a["memberships"][0]["company_id"]

        reg_b = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-b@orgbeta.com",
                "password": "StrongPassword123!",
                "full_name": "Beta Owner",
                "tenant_name": "Beta Org",
            },
            format="json",
        ).json()
        self.token_b = reg_b["access"]
        self.tenant_b = reg_b["memberships"][0]["tenant_id"]
        self.company_b = reg_b["memberships"][0]["company_id"]

    def test_org_crud_and_cross_tenant_isolation(self) -> None:
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )

        # Create Company
        comp_res = self.client.post("/api/v1/tenants/companies", {"name": "Alpha Retail"}, format="json")
        self.assertEqual(comp_res.status_code, 201)
        new_company_id = comp_res.json()["id"]

        # Create Branch
        branch_res = self.client.post(
            "/api/v1/tenants/branches",
            {"company": new_company_id, "name": "Dhaka Flagship", "code": "DHK-01", "address": "Gulshan 2"},
            format="json",
        )
        self.assertEqual(branch_res.status_code, 201)
        branch_id = branch_res.json()["id"]

        # Create Warehouse
        wh_res = self.client.post(
            "/api/v1/tenants/warehouses",
            {"company": new_company_id, "branch": branch_id, "name": "Central Hub", "code": "WH-01"},
            format="json",
        )
        self.assertEqual(wh_res.status_code, 201)

        # Cross-tenant isolation: Tenant A cannot create a branch under Tenant B's company
        cross_res = self.client.post(
            "/api/v1/tenants/branches",
            {"company": self.company_b, "name": "Injected Branch"},
            format="json",
        )
        self.assertEqual(cross_res.status_code, 400)

        # Tenant B cannot see Tenant A's branches
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_b}",
            HTTP_X_TENANT_ID=self.tenant_b,
        )
        list_b = self.client.get("/api/v1/tenants/branches")
        self.assertEqual(list_b.status_code, 200)
        self.assertEqual(len(list_b.json()["branches"]), 0)

        self.assertTrue(AuditEvent.objects.filter(action="org.company_created").exists())
        self.assertTrue(AuditEvent.objects.filter(action="org.branch_created").exists())
        self.assertTrue(AuditEvent.objects.filter(action="org.warehouse_created").exists())

    def test_staff_invitation_accept_rbac_and_revoke(self) -> None:
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )

        # Invite Beta Owner as 'staff' into Alpha Org
        inv_res = self.client.post(
            "/api/v1/team/invitations",
            {"email": "owner-b@orgbeta.com", "company_id": self.company_a, "role_code": "staff"},
            format="json",
        )
        self.assertEqual(inv_res.status_code, 201)
        inv_token = inv_res.json()["token"]

        # Create a second invite and revoke it
        inv2_res = self.client.post(
            "/api/v1/team/invitations",
            {"email": "temp@orgalpha.com", "company_id": self.company_a, "role_code": "manager"},
            format="json",
        )
        self.assertEqual(inv2_res.status_code, 201)
        revoke_res = self.client.post(f"/api/v1/team/invitations/{inv2_res.json()['id']}/revoke")
        self.assertEqual(revoke_res.status_code, 200)
        self.assertEqual(revoke_res.json()["status"], "revoked")

        # User B accepts the first invitation
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token_b}")
        accept_res = self.client.post(
            "/api/v1/team/invitations/accept",
            {"token": inv_token},
            format="json",
        )
        self.assertEqual(accept_res.status_code, 200)
        membership_id = accept_res.json()["membership"]["id"]

        # User B (staff role) is blocked from creating a company in Tenant A (RBAC)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_b}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )
        rbac_fail = self.client.post("/api/v1/tenants/companies", {"name": "Unauthorized Co"}, format="json")
        self.assertEqual(rbac_fail.status_code, 403)
        self.assertEqual(rbac_fail.json()["code"], "insufficient_role_permission")

        # Owner A promotes User B to 'admin'
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )
        promote_res = self.client.patch(
            f"/api/v1/team/members/{membership_id}",
            {"role_code": "admin"},
            format="json",
        )
        self.assertEqual(promote_res.status_code, 200)
        self.assertEqual(promote_res.json()["role_code"], "admin")
