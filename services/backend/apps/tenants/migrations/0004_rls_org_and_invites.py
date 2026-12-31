"""PostgreSQL Row-Level Security (RLS) migration for branches, warehouses, and staff_invitations."""

from django.db import migrations


RLS_TABLES = (
    "branches",
    "warehouses",
    "staff_invitations",
)


def apply_rls(apps, schema_editor) -> None:
    if schema_editor.connection.vendor != "postgresql":
        return
    with schema_editor.connection.cursor() as cursor:
        for table in RLS_TABLES:
            cursor.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;")
            cursor.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY;")
            cursor.execute(
                f"""
                DROP POLICY IF EXISTS tenant_isolation_policy ON {table};
                CREATE POLICY tenant_isolation_policy ON {table}
                    USING (
                        current_setting('app.current_tenant_id', true) IS NULL
                        OR current_setting('app.current_tenant_id', true) = ''
                        OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
                    )
                    WITH CHECK (
                        current_setting('app.current_tenant_id', true) IS NULL
                        OR current_setting('app.current_tenant_id', true) = ''
                        OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
                    );
                """
            )


def revert_rls(apps, schema_editor) -> None:
    if schema_editor.connection.vendor != "postgresql":
        return
    with schema_editor.connection.cursor() as cursor:
        for table in RLS_TABLES:
            cursor.execute(f"DROP POLICY IF EXISTS tenant_isolation_policy ON {table};")
            cursor.execute(f"ALTER TABLE {table} NO FORCE ROW LEVEL SECURITY;")
            cursor.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;")


class Migration(migrations.Migration):
    dependencies = [
        ("tenants", "0003_company_is_active_branch_warehouse_and_more"),
        ("identity", "0002_alter_user_groups_alter_user_user_permissions_and_more"),
    ]

    operations = [
        migrations.RunPython(apply_rls, reverse_code=revert_rls),
    ]
