"""PostgreSQL Row-Level Security (RLS) migration for tenant-scoped roles."""

from django.db import migrations


def apply_rls(apps, schema_editor) -> None:
    if schema_editor.connection.vendor != "postgresql":
        return
    with schema_editor.connection.cursor() as cursor:
        cursor.execute("ALTER TABLE roles ENABLE ROW LEVEL SECURITY;")
        cursor.execute("ALTER TABLE roles FORCE ROW LEVEL SECURITY;")
        cursor.execute(
            """
            DROP POLICY IF EXISTS tenant_isolation_policy ON roles;
            CREATE POLICY tenant_isolation_policy ON roles
                USING (
                    current_setting('app.current_tenant_id', true) IS NULL
                    OR current_setting('app.current_tenant_id', true) = ''
                    OR tenant_id IS NULL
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
        cursor.execute("DROP POLICY IF EXISTS tenant_isolation_policy ON roles;")
        cursor.execute("ALTER TABLE roles NO FORCE ROW LEVEL SECURITY;")
        cursor.execute("ALTER TABLE roles DISABLE ROW LEVEL SECURITY;")


class Migration(migrations.Migration):
    dependencies = [
        ("tenants", "0004_rls_org_and_invites"),
        ("identity", "0003_role_tenant_alter_role_code_and_more"),
    ]

    operations = [
        migrations.RunPython(apply_rls, reverse_code=revert_rls),
    ]
