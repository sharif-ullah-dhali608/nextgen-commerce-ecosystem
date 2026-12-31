"""Procurement serializers with atomic stock ledger updates & cross-tenant FK guards."""

from decimal import Decimal
from typing import Any

from django.db import transaction
from rest_framework import serializers

from apps.audit.services import record_audit_event
from apps.catalog.models import Product
from apps.inventory.models import StockBalance, StockMovement
from apps.procurement.models import Purchase, PurchaseItem, Supplier
from apps.tenants.models import Branch


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = ["id", "tenant_id", "name", "email", "phone", "address", "status", "created_at"]
        read_only_fields = ["id", "tenant_id", "created_at"]


class PurchaseItemInputSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    qty = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.01"))
    cost = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.00"))
    sell_price = serializers.DecimalField(max_digits=14, decimal_places=2, required=False, default=Decimal("0.00"))
    tax_amount = serializers.DecimalField(max_digits=14, decimal_places=2, required=False, default=Decimal("0.00"))


class PurchaseItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_code = serializers.CharField(source="product.product_code", read_only=True)

    class Meta:
        model = PurchaseItem
        fields = ["id", "product", "product_name", "product_code", "qty", "cost", "sell_price", "tax_amount", "total"]


class PurchaseSerializer(serializers.ModelSerializer):
    items = PurchaseItemInputSerializer(many=True, write_only=True)
    line_items = PurchaseItemSerializer(source="items", many=True, read_only=True)
    supplier_name = serializers.CharField(source="supplier.name", read_only=True)

    class Meta:
        model = Purchase
        fields = [
            "id", "tenant_id", "branch", "supplier", "supplier_name",
            "purchase_date", "reference_no", "note_remarks", "attachments",
            "subtotal", "order_tax_pct", "shipping_charge", "discount_amount",
            "payable_amount", "payment_method", "amount_paid",
            "due_amount", "change_amount", "status", "items", "line_items", "created_at",
        ]
        read_only_fields = [
            "id", "tenant_id", "supplier_name", "subtotal", "payable_amount",
            "due_amount", "change_amount", "status", "line_items", "created_at",
        ]

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        request = self.context.get("request")
        tenant_id = getattr(request, "tenant_id", None) if request else None

        supplier = attrs.get("supplier")
        if supplier and tenant_id and str(supplier.tenant_id) != str(tenant_id):
            raise serializers.ValidationError({"supplier": "Supplier does not belong to the active tenant."})

        branch = attrs.get("branch")
        if branch and tenant_id and str(branch.tenant_id) != str(tenant_id):
            raise serializers.ValidationError({"branch": "Branch does not belong to the active tenant."})

        items = attrs.get("items", [])
        if not items:
            raise serializers.ValidationError({"items": "At least one purchase item is required."})

        for item in items:
            if tenant_id and str(item["product"].tenant_id) != str(tenant_id):
                raise serializers.ValidationError({"items": "One or more products do not belong to the active tenant."})

        return attrs

    @transaction.atomic
    def create(self, validated_data: dict[str, Any]) -> Purchase:
        request = self.context.get("request")
        items_data = validated_data.pop("items")
        tenant_id = validated_data["tenant_id"]
        branch: Branch | None = validated_data.get("branch")

        subtotal = Decimal("0.00")
        for item in items_data:
            line_total = (item["qty"] * item["cost"]) + item.get("tax_amount", Decimal("0.00"))
            subtotal += line_total

        order_tax_pct = validated_data.get("order_tax_pct", Decimal("0.00"))
        shipping = validated_data.get("shipping_charge", Decimal("0.00"))
        discount = validated_data.get("discount_amount", Decimal("0.00"))
        tax_value = (subtotal * order_tax_pct) / Decimal("100.00")
        payable = max(Decimal("0.00"), subtotal + tax_value + shipping - discount)

        amount_paid = validated_data.get("amount_paid", Decimal("0.00"))
        due = max(Decimal("0.00"), payable - amount_paid)
        change = max(Decimal("0.00"), amount_paid - payable)

        purchase = Purchase.objects.create(
            **validated_data,
            subtotal=subtotal,
            payable_amount=payable,
            due_amount=due,
            change_amount=change,
            status="confirmed",
        )

        for item in items_data:
            product: Product = item["product"]
            qty: Decimal = item["qty"]
            cost: Decimal = item["cost"]
            sell_price: Decimal = item.get("sell_price") or product.selling_price
            tax_amt: Decimal = item.get("tax_amount", Decimal("0.00"))
            line_total = (qty * cost) + tax_amt

            PurchaseItem.objects.create(
                tenant_id=tenant_id,
                purchase=purchase,
                product=product,
                qty=qty,
                cost=cost,
                sell_price=sell_price,
                tax_amount=tax_amt,
                total=line_total,
            )

            # Update Product stock & latest cost
            product.current_stock = product.current_stock + qty
            product.purchase_price = cost
            if sell_price > 0:
                product.selling_price = sell_price
            product.save(update_fields=["current_stock", "purchase_price", "selling_price"])

            # Update StockBalance & StockMovement ledger
            balance, _ = StockBalance.objects.get_or_create(
                tenant_id=tenant_id,
                product=product,
                branch=branch,
                defaults={"quantity": Decimal("0.00")},
            )
            balance.quantity = balance.quantity + qty
            balance.save(update_fields=["quantity"])

            StockMovement.objects.create(
                tenant_id=tenant_id,
                product=product,
                branch=branch,
                movement_type="purchase_in",
                quantity_delta=qty,
                reference_type="purchase",
                reference_id=str(purchase.id),
                note=f"Purchase {purchase.reference_no}",
            )

        record_audit_event(
            action="purchase.confirmed",
            resource_type="purchase",
            resource_id=purchase.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id if request and request.user.is_authenticated else None,
            metadata={"reference_no": purchase.reference_no, "payable_amount": str(payable)},
        )
        return purchase
