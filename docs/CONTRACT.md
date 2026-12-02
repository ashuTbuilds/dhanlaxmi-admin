# Dhanlaxmi Platform — Shared Database & Boundary Contract

**Status:** Active (Stage 1 Baseline; Stage 2 migrations pending)  
**Shared Supabase Project:** `ffgmjewghilxfebnhrol` (Region: `ap-south-1` Mumbai)  
**Source of Truth for SQL Migrations:** `Dhanlaxmi/supabase/migrations/` (ONLY repo permitted to author/edit migrations)  
**Type Synchronization:** `Dhanlaxmi Admin` runs `npm run sync-types` to generate `src/types/database.ts` from `../Dhanlaxmi/supabase/`.

---

## 1. Repository & Runtime Separation

| Product | Repository / Folder | Vercel Project | Purpose |
|---|---|---|---|
| Lender App | `~/Desktop/Dhanlaxmi` | `dhalaxmi` (`https://dhalaxmi.vercel.app`) | Multi-tenant lending ledger, P1–P5 loan engine, customer portal |
| Super Admin | `~/Desktop/Dhanlaxmi Admin` | `dhanlaxmi-admin` | Platform owner (`platform_admins`) control plane: tenants, plans, MRR, billing, backups metadata |

- **Hard Boundary**: The loan, interest, and penalty calculation engine (`F01`–`F32`, presets `P1`–`P5`) stays strictly inside `Dhanlaxmi`. `Dhanlaxmi Admin` must never copy, import, or re-implement loan formulas.
- **No Fake Data**: Zero hard-coded KPI numbers, placeholder deltas, or mock charts. Real queries and real empty states only. Test tenants must carry `is_test = true`.

---

## 2. Tables & Ownership

### 2.1 Existing Lender Tables (in `Dhanlaxmi/supabase/complete_v15_schema.sql`)
`customers`, `loans`, `payments`, `documents`, `reminders`, `audit_logs`, `partners`, `partner_transactions`, `capital_accounts`, `capital_transactions`, `portal_users`, `upi_payment_submissions`.
- Multi-tenancy (Stage 2/5): each tenant-scoped lender table receives `tenant_id UUID REFERENCES public.tenants(id)` with strict RLS scoped by `tenant_members`.

### 2.2 Multi-Tenant & Platform Tables (Stage 2 Migrations)
1. **`tenants`**: `id`, `name`, `slug`, `owner_user_id`, `status` (`trial` | `active` | `suspended` | `deleted`), `trial_ends_at`, `deleted_at` (30-day recovery window), `is_test` (boolean, default `false`), `created_at`, `updated_at`.
2. **`tenant_members`**: `id`, `tenant_id`, `user_id`, `role` (`owner` | `staff` | `viewer`), `invited_by`, `created_at`. Unique `(tenant_id, user_id)`.
3. **`platform_admins`**: `user_id` (PK, FK `auth.users`), `email`, `display_name`, `is_active`, `created_at`. **Added ONLY via manual SQL by owner.** No signup, API route, or UI path may ever insert into `platform_admins`.
4. **`plans`**: `id`, `code`, `name`, `monthly_price_paise` (`BIGINT`), `yearly_price_paise` (`BIGINT`), `max_customers`, `max_loans`, `max_staff`, `max_storage_mb`, `is_active`, `created_at`.
5. **`subscriptions`**: `id`, `tenant_id`, `plan_id`, `billing_cycle` (`monthly` | `yearly`), `status` (`trialing` | `active` | `past_due` | `suspended` | `cancelled`), `current_period_start`, `current_period_end`, `created_at`, `updated_at`.
6. **`subscription_payments`**: **Immutable ledger.** `id`, `tenant_id`, `subscription_id`, `amount_paise` (`BIGINT` — positive for payment, negative/reversal via linked row), `payment_type` (`payment` | `reversal`), `reversed_payment_id`, `reason`, `payment_method`, `reference_number`, `billing_month` (`YYYY-MM`), `recorded_by`, `paid_at`, `created_at`. Never edited or deleted; corrections use reversal + new entry with mandatory reason.
7. **`platform_audit_log`**: Append-only audit trail for every Super Admin action (`actor_user_id`, `action`, `target_tenant_id`, `metadata`, `created_at`).
8. **`tenant_backups`**: Metadata only (`id`, `tenant_id`, `backup_number`, `size_bytes`, `storage_path`, `created_by`, `created_at`).
9. **`support_access_grants`**: Optional, tenant-approved, time-boxed (`expires_at <= granted_at + interval '24 hours'`) support access (`id`, `tenant_id`, `granted_by_user_id`, `admin_user_id`, `reason`, `expires_at`, `revoked_at`, `created_at`). Every view is audit-logged.

---

## 3. Roles & Security Rules

- **Tenant Roles** (`tenant_members.role`):
  - `owner`: full workspace control, invites staff/viewers, exports/backups, grants/revokes 24h support access.
  - `staff`: operational lending writes (customers, loans, payments) within plan limits.
  - `viewer`: read-only access to tenant workspace.
- **Suspended Tenant Rule**: When `tenants.status = 'suspended'`, all tenant writes are blocked by RLS & server checks; only read-only viewing and data export/backup remain permitted. Tenant data is never auto-deleted.
- **Soft Delete Rule**: Soft-deleted tenants (`status = 'deleted'`, `deleted_at` set) have a 30-day recovery window before permanent purge by explicit owner action.
- **Super Admin Auth**: Requires Supabase Auth session AND verified TOTP MFA (`aal2`) AND active row in `public.platform_admins`. `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only.

---

## 4. Money, Dates & MRR Formula

- **Money Unit**: Integer **paise** (`BIGINT`, `1 INR = 100 paise`). Never store billing money as floats.
- **Display Format**: Indian numbering (`Rs 1,00,000` / `₹1,00,000`) with tabular numerals; dates `DD/MM/YYYY`.
- **MRR Formula**:
  - Computed in integer paise across active, non-test (`is_test = false`), paid subscriptions (`subscriptions.status = 'active'`):
  - Monthly plan: `plans.monthly_price_paise`
  - Yearly plan: `FLOOR(plans.yearly_price_paise / 12)` (integer division in paise)
  - Total MRR = sum of monthly-equivalent paise across all active paid subscriptions.
- **Income Per Tenant Per Month**:
  - Sum of `subscription_payments.amount_paise` (including reversals) grouped by `(tenant_id, billing_month)`. Must reconcile to recorded `subscription_payments` rows to the paisa.

---

## 5. Planned RPCs (Stage 2)

- `public.is_platform_admin()` — `SECURITY DEFINER` check returning boolean for `auth.uid()` in `platform_admins` with `is_active = true`.
- `public.is_tenant_member(p_tenant_id UUID)` — `SECURITY DEFINER` check for `tenant_members`.
- `public.get_platform_summary()` — returns aggregate tenant counts, MRR paise, collected this month paise, pending dues paise, churn count (never customer PII).
- `public.get_tenant_usage_counts(p_tenant_id UUID)` — returns aggregate counts (`customers_count`, `loans_count`, `staff_count`, `storage_bytes`) only.
- `public.get_monthly_income_per_tenant(p_billing_month TEXT)` — returns per-tenant net payment totals reconciling to `subscription_payments`.

---

## 6. Privacy Rule (Non-Negotiable)

Super Admin (`Dhanlaxmi Admin`) **MUST NEVER** query or display tenant borrower names, mobile/WhatsApp numbers, addresses, Aadhaar/PAN numbers, individual loan details, payment notes, or KYC documents. Super Admin sees **counts, storage bytes, billing/MRR, audit logs, and backup metadata (number, timestamp, size)** only—unless a tenant owner explicitly grants a 24-hour, audit-logged `support_access_grants` token.
