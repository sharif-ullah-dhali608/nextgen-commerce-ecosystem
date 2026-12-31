"""Assigns a trace/request ID to every incoming request."""

from collections.abc import Callable
import uuid

from django.http import HttpRequest, HttpResponse

from apps.core.context import set_trace_id


class RequestIDMiddleware:
    HEADER_NAME = "HTTP_X_REQUEST_ID"
    RESPONSE_HEADER = "X-Request-ID"

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        trace_id = request.META.get(self.HEADER_NAME) or str(uuid.uuid4())
        request.trace_id = trace_id  # type: ignore[attr-defined]
        set_trace_id(trace_id)
        try:
            response = self.get_response(request)
            response[self.RESPONSE_HEADER] = trace_id
            return response
        finally:
            set_trace_id("")
