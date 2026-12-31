"""Team & Staff Invitation URL routes under /api/v1/team/."""

from django.urls import path

from apps.identity.team_views import (
    RoleDetailView,
    RoleListView,
    StaffInvitationAcceptView,
    StaffInvitationListCreateView,
    StaffInvitationRevokeView,
    TeamMemberListView,
    TeamMemberUpdateView,
)

urlpatterns = [
    path("roles", RoleListView.as_view(), name="team-role-list"),
    path("roles/<uuid:role_id>", RoleDetailView.as_view(), name="team-role-detail"),
    path("members", TeamMemberListView.as_view(), name="team-member-list"),
    path("members/<uuid:membership_id>", TeamMemberUpdateView.as_view(), name="team-member-update"),
    path("invitations", StaffInvitationListCreateView.as_view(), name="team-invitation-list-create"),
    path("invitations/accept", StaffInvitationAcceptView.as_view(), name="team-invitation-accept"),
    path("invitations/<uuid:invitation_id>/revoke", StaffInvitationRevokeView.as_view(), name="team-invitation-revoke"),
]
