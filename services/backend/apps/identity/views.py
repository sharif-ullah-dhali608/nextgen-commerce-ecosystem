"""Auth API views: register, login, refresh, me."""

from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from apps.identity.models import Membership
from apps.identity.serializers import (
    LoginSerializer,
    MembershipSummarySerializer,
    RegisterSerializer,
    UserProfileSerializer,
)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=RegisterSerializer,
        responses={201: dict},
        summary="Register a new user, tenant, company, subdomain, and owner membership atomically",
    )
    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = serializer.save()

        return Response(
            {
                "access": result["access"],
                "refresh": result["refresh"],
                "user": UserProfileSerializer(result["user"]).data,
                "memberships": [MembershipSummarySerializer(result["membership"]).data],
                "domain": result["domain"].domain,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(
        request=LoginSerializer,
        responses={200: dict},
        summary="Authenticate user and return JWT tokens + memberships",
    )
    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        return Response(
            {
                "access": data["access"],
                "refresh": data["refresh"],
                "user": UserProfileSerializer(data["user"]).data,
                "memberships": MembershipSummarySerializer(data["memberships"], many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class RefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(
        responses={200: dict},
        summary="Get current authenticated user and active memberships",
    )
    def get(self, request: Request) -> Response:
        memberships = (
            Membership.objects.filter(user=request.user, is_active=True)
            .select_related("tenant", "company", "role")
            .order_by("created_at")
        )
        return Response(
            {
                "user": UserProfileSerializer(request.user).data,
                "active_tenant_id": getattr(request, "tenant_id", None),
                "memberships": MembershipSummarySerializer(memberships, many=True).data,
            },
            status=status.HTTP_200_OK,
        )
