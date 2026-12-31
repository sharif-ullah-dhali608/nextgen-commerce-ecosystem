"""Request-scoped context variables for trace_id and tenant_id."""

from contextvars import ContextVar

_trace_id_var: ContextVar[str] = ContextVar("trace_id", default="")
_tenant_id_var: ContextVar[str | None] = ContextVar("current_tenant_id", default=None)


def set_trace_id(trace_id: str) -> None:
    _trace_id_var.set(trace_id)


def get_trace_id() -> str:
    return _trace_id_var.get()


def set_current_tenant_id(tenant_id: str | None) -> None:
    _tenant_id_var.set(tenant_id)


def get_current_tenant_id() -> str | None:
    return _tenant_id_var.get()
