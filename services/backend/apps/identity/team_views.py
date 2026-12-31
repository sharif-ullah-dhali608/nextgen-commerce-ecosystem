"""Team, Role, Membership, and StaffInvitation views (tenant-scoped + RBAC + audit)."""

import secrets
import uuid

from django.db import models, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, serializers, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record_audit_event
from apps.core.exceptions import DomainAPIException
from apps.identity.models import Membership, Role, StaffInvitation
from apps.tenants.models import Company
from apps.tenants.permissions import HasActiveTenantMembership, HasTenantAdminRole


DEFAULT_ROLES = (
    ("owner", "Owner", "Full tenant & company ownership"),
    ("admin", "Admin", "Organization, staff, and settings administration"),
    ("manager", "Manager", "Branch and warehouse operations management"),
    ("staff", "Staff", "Standard operational access"),
)


def ensure_default_roles() -> None:
    for code, name, desc in DEFAULT_ROLES:
        Role.objects.get_or_create(tenant=None, code=code, defaults={"name": name, "description": desc})


class InvalidInvitationError(DomainAPIException):
    status_code = 400
    default_code = "invalid_invitation"
    default_detail = "Invitation is invalid or no longer pending."


class RoleListView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def get(self, request: Request) -> Response:
        ensure_default_roles()
        tenant_id = getattr(request, "tenant_id")
        roles_qs = Role.objects.filter(Q(tenant_id=tenant_id) | Q(tenant__isnull=True)).order_by("code")
        counts = {
            row["role_id"]: row["total"]
            for row in Membership.objects.filter(tenant_id=tenant_id, is_active=True)
            .values("role_id")
            .order_by()
            .annotate(total=models.Count("id"))
        }
        roles = [
            {
                "id": str(r.id),
                "code": r.code,
                "name": r.name,
                "description": r.description,
                "total_users": counts.get(r.id, 0),
            }
            for r in roles_qs
        ]
        return Response({"roles": roles}, status=status.HTTP_200_OK)

    def post(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        name = str(request.data.get("name", "")).strip()
        raw_code = str(request.data.get("code", "")).strip().lower()
        if not name:
            raise serializers.ValidationError({"name": "Group name is required."})
        slug_code = raw_code or "-".join(name.lower().split())
        if Role.objects.filter(Q(tenant_id=tenant_id) | Q(tenant__isnull=True), code=slug_code).exists():
            raise serializers.ValidationError({"code": "A role with this slug already exists in this workspace."})
        role = Role.objects.create(
            tenant_id=tenant_id,
            code=slug_code,
            name=name,
            description=str(request.data.get("description", "")).strip(),
        )
        record_audit_event(
            action="team.role_created",
            resource_type="role",
            resource_id=role.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"code": role.code, "name": role.name},
        )
        return Response(
            {"id": str(role.id), "code": role.code, "name": role.name, "description": role.description, "total_users": 0},
            status=status.HTTP_201_CREATED,
        )


class RoleDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def delete(self, request: Request, role_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        role = get_object_or_404(Role, id=role_id, tenant_id=tenant_id)
        if Membership.objects.filter(tenant_id=tenant_id, role=role).exists():
            raise InvalidInvitationError("Cannot delete a role that is currently assigned to users.")
        rid = role.id
        role.delete()
        record_audit_event(
            action="team.role_deleted",
            resource_type="role",
            resource_id=rid,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class TeamMemberSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source="user.id", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    company_id = serializers.UUIDField(source="company.id", read_only=True)
    company_name = serializers.CharField(source="company.name", read_only=True)
    role_code = serializers.CharField(source="role.code", read_only=True)
    role_name = serializers.CharField(source="role.name", read_only=True)

    class Meta:
        model = Membership
        fields = [
            "id",
            "user_id",
            "email",
            "full_name",
            "company_id",
            "company_name",
            "role_code",
            "role_name",
            "is_active",
            "created_at",
        ]


class TeamMemberListView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership]

    def get(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        qs = (
            Membership.objects.filter(tenant_id=tenant_id)
            .select_related("user", "company", "role")
            .order_by("-created_at")
        )
        return Response({"members": TeamMemberSerializer(qs, many=True).data}, status=status.HTTP_200_OK)


class TeamMemberUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def patch(self, request: Request, membership_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        membership = get_object_or_404(Membership, id=membership_id, tenant_id=tenant_id)

        role_code = request.data.get("role_code")
        if role_code:
            ensure_default_roles()
            role = get_object_or_404(
                Role.objects.filter(Q(tenant_id=tenant_id) | Q(tenant__isnull=True)),
                code=str(role_code).strip().lower(),
            )
            membership.role = role

        if "is_active" in request.data:
            membership.is_active = bool(request.data["is_active"])

        membership.save(update_fields=["role", "is_active"])
        record_audit_event(
            action="team.member_updated",
            resource_type="membership",
            resource_id=membership.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"role_code": membership.role.code, "is_active": membership.is_active},
        )
        return Response(TeamMemberSerializer(membership).data, status=status.HTTP_200_OK)


class StaffInvitationSerializer(serializers.ModelSerializer):
    company_id = serializers.UUIDField(source="company.id", read_only=True)
    company_name = serializers.CharField(source="company.name", read_only=True)
    role_code = serializers.CharField(source="role.code", read_only=True)
    role_name = serializers.CharField(source="role.name", read_only=True)

    class Meta:
        model = StaffInvitation
        fields = [
            "id",
            "tenant_id",
            "company_id",
            "company_name",
            "role_code",
            "role_name",
            "email",
            "token",
            "status",
            "accepted_at",
            "created_at",
        ]


class StaffInvitationListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def get(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        qs = StaffInvitation.objects.filter(tenant_id=tenant_id).select_related("company", "role")
        return Response({"invitations": StaffInvitationSerializer(qs, many=True).data}, status=status.HTTP_200_OK)

    def post(self, request: Request) -> Response:
        tenant_id = getattr(request, "tenant_id")
        ensure_default_roles()

        email = str(request.data.get("email", "")).strip().lower()
        company_id = request.data.get("company_id")
        role_code = str(request.data.get("role_code", "staff")).strip().lower()

        if not email:
            raise serializers.ValidationError({"email": "Email is required."})

        company = get_object_or_404(Company, id=company_id, tenant_id=tenant_id)
        role = get_object_or_404(
            Role.objects.filter(Q(tenant_id=tenant_id) | Q(tenant__isnull=True)),
            code=role_code,
        )

        invitation = StaffInvitation.objects.create(
            tenant_id=tenant_id,
            company=company,
            role=role,
            email=email,
            invited_by=request.user,
            token=f"ece-inv-{secrets.token_hex(16)}",
            status=StaffInvitation.Status.PENDING,
        )

        record_audit_event(
            action="team.invitation_created",
            resource_type="staff_invitation",
            resource_id=invitation.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"email": email, "role_code": role.code, "company_id": str(company.id)},
        )
        return Response(StaffInvitationSerializer(invitation).data, status=status.HTTP_201_CREATED)


class StaffInvitationRevokeView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasActiveTenantMembership, HasTenantAdminRole]

    def post(self, request: Request, invitation_id: uuid.UUID) -> Response:
        tenant_id = getattr(request, "tenant_id")
        invitation = get_object_or_404(StaffInvitation, id=invitation_id, tenant_id=tenant_id)
        if invitation.status != StaffInvitation.Status.PENDING:
            raise InvalidInvitationError("Only pending invitations can be revoked.")

        invitation.status = StaffInvitation.Status.REVOKED
        invitation.save(update_fields=["status"])
        record_audit_event(
            action="team.invitation_revoked",
            resource_type="staff_invitation",
            resource_id=invitation.id,
            tenant_id=tenant_id,
            actor_user_id=request.user.id,
            metadata={"email": invitation.email},
        )
        return Response(StaffInvitationSerializer(invitation).data, status=status.HTTP_200_OK)


class StaffInvitationAcceptView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request: Request) -> Response:
        token = str(request.data.get("token", "")).strip()
        if not token:
            raise InvalidInvitationError("Invitation token is required.")

        invitation = get_object_or_404(StaffInvitation, token=token)
        if invitation.status != StaffInvitation.Status.PENDING:
            raise InvalidInvitationError()

        membership, _created = Membership.objects.update_or_create(
            user=request.user,
            tenant=invitation.tenant,
            company=invitation.company,
            defaults={"role": invitation.role, "is_active": True},
        )

        invitation.status = StaffInvitation.Status.ACCEPTED
        invitation.accepted_at = timezone.now()
        invitation.save(update_fields=["status", "accepted_at"])

        record_audit_event(
            action="team.invitation_accepted",
            resource_type="staff_invitation",
            resource_id=invitation.id,
            tenant_id=invitation.tenant_id,
            actor_user_id=request.user.id,
            metadata={"membership_id": str(membership.id)},
        )

        return Response(
            {
                "invitation": StaffInvitationSerializer(invitation).data,
                "membership": TeamMemberSerializer(membership).data,
            },
            status=status.HTTP_200_OK,
        )
