"""Organization CRUD views: Companies, Branches, Warehouses (tenant-scoped + RBAC + audit)."""

import uuid

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record_audit_event
from apps.tenants.models import Branch, Company, Warehouse
from apps.tenants.permissions import HasActiveTenantMembership, HasTenantAdminRole
from apps.tenants.serializers import BranchSerializer, CompanySerializer, WarehouseSerializer


class CompanyListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    @extend_schema(responses={200: CompanySerializer(many=True)}, summary="List tenant companies")
    def get(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        qs = Company.objects.filter(tenant_id=tenant_id).order_by("-created_at")
        return Response({"companies": CompanySerializer(qs, many=True).data}, status=status.HTTP_200_OK)

    @extend_schema(request=CompanySerializer, responses={201: CompanySerializer}, summary="Create a company")
    def post(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        serializer = CompanySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        company = serializer.save(tenant_id=tenant_id)
        record_audit_event(
            action="org.company_created",
            resource_type="company",
            resource_id=company.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"name": company.name},
        )
        return Response(CompanySerializer(company).data, status=status.HTTP_201_CREATED)


class CompanyDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def patch(self, request: Request, company_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        company = get_object_or_404(Company, id=company_id, tenant_id=tenant_id)
        serializer = CompanySerializer(company, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        company = serializer.save()
        record_audit_event(
            action="org.company_updated",
            resource_type="company",
            resource_id=company.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"name": company.name, "is_active": company.is_active},
        )
        return Response(CompanySerializer(company).data, status=status.HTTP_200_OK)

    def delete(self, request: Request, company_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        company = get_object_or_404(Company, id=company_id, tenant_id=tenant_id)
        cid = company.id
        company.delete()
        record_audit_event(
            action="org.company_deleted",
            resource_type="company",
            resource_id=cid,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class BranchListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    @extend_schema(responses={200: BranchSerializer(many=True)}, summary="List tenant branches")
    def get(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        qs = Branch.objects.filter(tenant_id=tenant_id).select_related("company").order_by("-created_at")
        company_id = request.query_params.get("company_id")
        if company_id:
            qs = qs.filter(company_id=company_id)
        return Response({"branches": BranchSerializer(qs, many=True).data}, status=status.HTTP_200_OK)

    @extend_schema(request=BranchSerializer, responses={201: BranchSerializer}, summary="Create a branch")
    def post(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        serializer = BranchSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        branch = serializer.save(tenant_id=tenant_id)
        record_audit_event(
            action="org.branch_created",
            resource_type="branch",
            resource_id=branch.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"name": branch.name, "company_id": str(branch.company_id)},
        )
        return Response(BranchSerializer(branch).data, status=status.HTTP_201_CREATED)


class BranchDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def patch(self, request: Request, branch_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        branch = get_object_or_404(Branch, id=branch_id, tenant_id=tenant_id)
        serializer = BranchSerializer(branch, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        branch = serializer.save()
        record_audit_event(
            action="org.branch_updated",
            resource_type="branch",
            resource_id=branch.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"name": branch.name, "is_active": branch.is_active},
        )
        return Response(BranchSerializer(branch).data, status=status.HTTP_200_OK)

    def delete(self, request: Request, branch_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        branch = get_object_or_404(Branch, id=branch_id, tenant_id=tenant_id)
        bid = branch.id
        branch.delete()
        record_audit_event(
            action="org.branch_deleted",
            resource_type="branch",
            resource_id=bid,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class WarehouseListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    @extend_schema(responses={200: WarehouseSerializer(many=True)}, summary="List tenant warehouses")
    def get(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        qs = Warehouse.objects.filter(tenant_id=tenant_id).select_related("company", "branch").order_by("-created_at")
        company_id = request.query_params.get("company_id")
        if company_id:
            qs = qs.filter(company_id=company_id)
        return Response({"warehouses": WarehouseSerializer(qs, many=True).data}, status=status.HTTP_200_OK)

    @extend_schema(request=WarehouseSerializer, responses={201: WarehouseSerializer}, summary="Create a warehouse")
    def post(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        serializer = WarehouseSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        warehouse = serializer.save(tenant_id=tenant_id)
        record_audit_event(
            action="org.warehouse_created",
            resource_type="warehouse",
            resource_id=warehouse.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"name": warehouse.name, "company_id": str(warehouse.company_id)},
        )
        return Response(WarehouseSerializer(warehouse).data, status=status.HTTP_201_CREATED)


class WarehouseDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def patch(self, request: Request, warehouse_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        warehouse = get_object_or_404(Warehouse, id=warehouse_id, tenant_id=tenant_id)
        serializer = WarehouseSerializer(warehouse, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        warehouse = serializer.save()
        record_audit_event(
            action="org.warehouse_updated",
            resource_type="warehouse",
            resource_id=warehouse.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"name": warehouse.name, "is_active": warehouse.is_active},
        )
        return Response(WarehouseSerializer(warehouse).data, status=status.HTTP_200_OK)

    def delete(self, request: Request, warehouse_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        warehouse = get_object_or_404(Warehouse, id=warehouse_id, tenant_id=tenant_id)
        wid = warehouse.id
        warehouse.delete()
        record_audit_event(
            action="org.warehouse_deleted",
            resource_type="warehouse",
            resource_id=wid,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
