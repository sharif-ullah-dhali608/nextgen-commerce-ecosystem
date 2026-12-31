"""Audit logging helper."""

from typing import Any
import uuid

from apps.audit.models import AuditEvent
from apps.core.context import get_trace_id


def record_audit_event(
    *,
    action: str,
    resource_type: str,
    resource_id: str | uuid.UUID = "",
    tenant_id: str | uuid.UUID | None = None,
    actor_user_id: str | uuid.UUID | None = None,
    metadata: dict[str, Any] | None = None,
) -> AuditEvent:
    return AuditEvent.objects.create(
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id else "",
        metadata=metadata or {},
        trace_id=get_trace_id(),
    )
