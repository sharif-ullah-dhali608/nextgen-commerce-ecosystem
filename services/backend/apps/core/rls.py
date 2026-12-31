"""PostgreSQL Row-Level Security (RLS) session helpers."""

from django.db import connection


def set_tenant_rls(tenant_id: str | None) -> None:
    """Set app.current_tenant_id on PostgreSQL connections; no-op on SQLite."""
    if connection.vendor != "postgresql":
        return
    value = str(tenant_id) if tenant_id else ""
    with connection.cursor() as cursor:
        cursor.execute("SELECT set_config('app.current_tenant_id', %s, false);", [value])


def clear_tenant_rls() -> None:
    """Reset app.current_tenant_id on PostgreSQL connections."""
    set_tenant_rls(None)
