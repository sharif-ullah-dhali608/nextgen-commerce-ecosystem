"""Standard JSON error envelope and DRF exception handler."""

from typing import Any

from django.http import JsonResponse
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler

from apps.core.context import get_trace_id


def build_error_payload(
    code: str,
    message: str,
    details: Any = None,
    trace_id: str | None = None,
) -> dict[str, Any]:
    return {
        "code": code,
        "message": message,
        "details": details,
        "trace_id": trace_id if trace_id is not None else get_trace_id(),
    }


def error_json_response(
    code: str,
    message: str,
    http_status: int,
    details: Any = None,
) -> JsonResponse:
    return JsonResponse(
        build_error_payload(code=code, message=message, details=details),
        status=http_status,
    )


class DomainAPIException(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "bad_request"
    default_detail = "Request failed."

    def __init__(self, message: str | None = None, code: str | None = None, details: Any = None):
        self.error_code = code or self.default_code
        self.error_message = message or self.default_detail
        self.error_details = details
        super().__init__(detail=self.error_message, code=self.error_code)


class TenantSuspendedError(DomainAPIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_code = "tenant_suspended"
    default_detail = "This tenant workspace is suspended."


class TenantNotFoundError(DomainAPIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_code = "tenant_not_found"
    default_detail = "Tenant could not be resolved."


class InvalidTenantHeaderError(DomainAPIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "invalid_tenant_header"
    default_detail = "X-Tenant-ID must be a valid UUID."


def custom_exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    response = exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, DomainAPIException):
        response.data = build_error_payload(
            code=exc.error_code,
            message=exc.error_message,
            details=exc.error_details,
        )
        return response

    code = getattr(exc, "default_code", "api_error")
    if isinstance(response.data, dict):
        message = str(response.data.get("detail", "Request validation failed."))
        details = response.data if "detail" not in response.data else None
    elif isinstance(response.data, list):
        message = "Request validation failed."
        details = response.data
    else:
        message = str(response.data)
        details = None

    response.data = build_error_payload(code=str(code), message=message, details=details)
    return response
