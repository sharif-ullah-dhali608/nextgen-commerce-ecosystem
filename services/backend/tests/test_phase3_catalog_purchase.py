"""Phase 3 tests: Catalog, Settings, Inventory Ledger, Purchases & Cross-Tenant Isolation."""

from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from apps.audit.models import AuditEvent
from apps.inventory.models import StockBalance, StockMovement


class Phase3CatalogAndPurchaseTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        reg_a = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-a@cat-alpha.com",
                "password": "StrongPassword123!",
                "full_name": "Alpha Owner",
                "tenant_name": "Cat Alpha",
            },
            format="json",
        ).json()
        self.token_a = reg_a["access"]
        self.tenant_a = reg_a["memberships"][0]["tenant_id"]
        self.company_a = reg_a["memberships"][0]["company_id"]

        reg_b = self.client.post(
            "/api/v1/auth/register",
            {
                "email": "owner-b@cat-beta.com",
                "password": "StrongPassword123!",
                "full_name": "Beta Owner",
                "tenant_name": "Cat Beta",
            },
            format="json",
        ).json()
        self.token_b = reg_b["access"]
        self.tenant_b = reg_b["memberships"][0]["tenant_id"]
        self.company_b = reg_b["memberships"][0]["company_id"]

    def test_catalog_crud_purchase_stock_ledger_and_isolation(self) -> None:
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_a}",
            HTTP_X_TENANT_ID=self.tenant_a,
        )

        # Create Branch A
        branch_a = self.client.post(
            "/api/v1/tenants/branches",
            {"company": self.company_a, "name": "Main Store", "code": "MS-01"},
            format="json",
        ).json()["id"]

        # Create Currency, TaxRate, Category, Brand, Unit, Box
        curr_a = self.client.post(
            "/api/v1/catalog/currencies",
            {"name": "Bangladeshi Taka", "code": "BDT", "symbol_left": "৳", "active_branches": [branch_a]},
            format="json",
        )
        self.assertEqual(curr_a.status_code, 201)

        tax_a = self.client.post(
            "/api/v1/catalog/tax-rates",
            {"name": "VAT 15%", "code_name": "VAT15", "rate_percent": "15.00", "available_branches": [branch_a]},
            format="json",
        )
        self.assertEqual(tax_a.status_code, 201)

        cat_a = self.client.post(
            "/api/v1/catalog/categories",
            {"name": "Electronics", "code": "ELEC", "slug": "electronics", "available_branches": [branch_a]},
            format="json",
        )
        self.assertEqual(cat_a.status_code, 201)
        cat_a_id = cat_a.json()["id"]

        brand_a = self.client.post(
            "/api/v1/catalog/brands",
            {"name": "Samsung", "code_name": "SAM"},
            format="json",
        )
        self.assertEqual(brand_a.status_code, 201)

        units_res = self.client.get("/api/v1/catalog/units")
        unit_a_id = units_res.json()[0]["id"]

        box_a = self.client.post(
            "/api/v1/catalog/boxes",
            {
                "name": "Red Bin A1",
                "code_name": "BX-001",
                "barcode_id": "88001122",
                "shelf_rack_number": "Rack-05",
                "max_capacity_qty": 200,
                "active_branches": [branch_a],
            },
            format="json",
        )
        self.assertEqual(box_a.status_code, 201)

        # Create Product
        prod_a = self.client.post(
            "/api/v1/catalog/products",
            {
                "name": "Galaxy Buds",
                "product_code": "SKU-1001",
                "category": cat_a_id,
                "brand": brand_a.json()["id"],
                "unit": unit_a_id,
                "box_shelf": box_a.json()["id"],
                "currency": curr_a.json()["id"],
                "purchase_price": "50.00",
                "selling_price": "75.00",
                "opening_stock": "10.00",
                "alert_quantity": "5.00",
                "available_branches": [branch_a],
            },
            format="json",
        )
        self.assertEqual(prod_a.status_code, 201)
        prod_a_id = prod_a.json()["id"]

        # Create Purchase -> atomically updates stock ledger
        sup_a_id = self.client.get("/api/v1/procurement/suppliers").json()[0]["id"]
        pur_res = self.client.post(
            "/api/v1/procurement/purchases",
            {
                "branch": branch_a,
                "supplier": sup_a_id,
                "purchase_date": "2026-12-30",
                "reference_no": "PO-2026-001",
                "order_tax_pct": "10.00",
                "amount_paid": "600.00",
                "items": [
                    {"product": prod_a_id, "qty": "10.00", "cost": "50.00", "sell_price": "80.00"}
                ],
            },
            format="json",
        )
        self.assertEqual(pur_res.status_code, 201)
        self.assertEqual(Decimal(pur_res.json()["payable_amount"]), Decimal("550.00"))
        self.assertEqual(Decimal(pur_res.json()["change_amount"]), Decimal("50.00"))

        # Verify Product current_stock = 10 + 10 = 20
        prod_get = self.client.get(f"/api/v1/catalog/products/{prod_a_id}")
        self.assertEqual(Decimal(prod_get.json()["current_stock"]), Decimal("20.00"))
        self.assertTrue(StockBalance.objects.filter(tenant_id=self.tenant_a, product_id=prod_a_id).exists())
        self.assertTrue(StockMovement.objects.filter(tenant_id=self.tenant_a, product_id=prod_a_id).exists())
        self.assertTrue(AuditEvent.objects.filter(action="purchase.confirmed", tenant_id=self.tenant_a).exists())

        # Cross-tenant isolation: Tenant B cannot view or reference Tenant A's records
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.token_b}",
            HTTP_X_TENANT_ID=self.tenant_b,
        )
        self.assertEqual(len(self.client.get("/api/v1/catalog/categories").json()), 0)
        self.assertEqual(len(self.client.get("/api/v1/catalog/products").json()), 0)
        self.assertEqual(self.client.get(f"/api/v1/catalog/products/{prod_a_id}").status_code, 404)
        self.assertEqual(
            self.client.post(
                "/api/v1/catalog/products",
                {
                    "name": "Hijack",
                    "product_code": "SKU-999",
                    "category": cat_a_id,
                    "unit": unit_a_id,
                    "purchase_price": "10.00",
                    "selling_price": "20.00",
                },
                format="json",
            ).status_code,
            400,
        )
