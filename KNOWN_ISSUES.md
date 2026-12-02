# Known Issues

1. Stage 2 SQL migrations (`tenants`, `tenant_members`, `platform_admins`, `plans`, `subscriptions`, `subscription_payments`, `platform_audit_log`) are not yet created or executed; Stage 1 dashboard shows a setup-pending notice and real empty states (`0` / `--`) until migrations are applied by the owner.
2. Local Node runtime is v22.23.4 while `.nvmrc` targets Node 24 LTS (Vercel build should use Node 24.x).
