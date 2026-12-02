import {
  Activity,
  AlertTriangle,
  Building2,
  CreditCard,
  IndianRupee,
  ShieldAlert,
  Users,
} from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/admin-guard";
import { formatCountIN, formatDateDDMMYYYY, formatPaiseToInr } from "@/lib/format";
import { getDashboardSnapshot } from "@/lib/queries/dashboard";
import { AdminShell } from "@/components/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await requireSuperAdmin();
  const snapshot = await getDashboardSnapshot();

  const kpis = [
    {
      label: "Total Tenants",
      value: formatCountIN(snapshot.totalTenants),
      sub: `${formatCountIN(snapshot.activeTenants)} active · ${formatCountIN(snapshot.trialTenants)} trial · ${formatCountIN(snapshot.suspendedTenants)} suspended`,
      icon: Building2,
    },
    {
      label: "Monthly Recurring Revenue",
      value: formatPaiseToInr(snapshot.mrrPaise, true),
      sub: "Active paid subscriptions (yearly / 12)",
      icon: IndianRupee,
    },
    {
      label: "Collected This Month",
      value: formatPaiseToInr(snapshot.collectedThisMonthPaise, true),
      sub: "Recorded subscription_payments (net of reversals)",
      icon: CreditCard,
    },
    {
      label: "Pending Dues / Churn",
      value: formatPaiseToInr(snapshot.pendingDuesPaise, true),
      sub: `${formatCountIN(snapshot.churnCount)} cancelled subscriptions`,
      icon: Users,
    },
  ];

  return (
    <AdminShell
      adminEmail={admin.email}
      displayName={admin.displayName}
      migrationsPending={admin.migrationsPending || snapshot.migrationsPending}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {(admin.migrationsPending || snapshot.migrationsPending) && (
          <Card className="border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30">
            <CardContent className="flex flex-col gap-2 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                    Stage 1 Active — Stage 2 SQL Migrations Pending
                  </p>
                  <p className="text-xs text-amber-900/90 dark:text-amber-200/90">
                    Multi-tenant tables (`tenants`, `tenant_members`, `platform_admins`, `plans`, `subscriptions`, `subscription_payments`, `platform_audit_log`) are not yet applied on Supabase. All KPI values below reflect live database state (0).
                  </p>
                </div>
              </div>
              <Badge variant="warning" className="shrink-0">
                Awaiting Stage 2 SQL
              </Badge>
            </CardContent>
          </Card>
        )}

        {/* KPI Cards */}
        <section aria-label="Platform summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide">
                    {kpi.label}
                  </CardDescription>
                  <Icon className="h-4 w-4 text-[var(--primary-emerald)]" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-semibold tracking-tight tabular-nums">
                    {kpi.value}
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                    {kpi.sub}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </section>

        {/* Empty-state panels */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[var(--primary-emerald)]" />
                Recent Tenants
              </CardTitle>
              <CardDescription>
                Aggregates & status only. Borrower PII is never queried or displayed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {snapshot.recentTenants.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-8 text-center">
                  <p className="text-sm font-medium">No tenants recorded yet</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {snapshot.migrationsPending
                      ? "Run Stage 2 migrations in the Supabase SQL Editor, then proceed to Stage 3."
                      : "Tenants created via lender signup or Super Admin invite will appear here."}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {snapshot.recentTenants.map((tenant) => (
                    <li key={tenant.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-medium">{tenant.name}</p>
                        <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                          Created {formatDateDDMMYYYY(tenant.createdAt)}
                        </p>
                      </div>
                      <Badge variant={tenant.status === "active" ? "emerald" : "neutral"}>
                        {tenant.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--primary-emerald)]" />
                Platform Audit Log
              </CardTitle>
              <CardDescription>
                Immutable log of Super Admin actions, billing reversals, and support grants.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {snapshot.recentAuditLogs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-8 text-center">
                  <p className="text-sm font-medium">No audit events recorded yet</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Every plan change, suspension, payment entry, and password reset will be logged here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {snapshot.recentAuditLogs.map((entry) => (
                    <li key={entry.id} className="flex items-center justify-between py-3 text-sm">
                      <span className="font-medium">{entry.action}</span>
                      <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {formatDateDDMMYYYY(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Privacy boundary reminder */}
        <Card>
          <CardContent className="flex items-center gap-3 p-4 text-xs text-[var(--text-secondary)]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--primary-emerald)]" />
            <span>
              Privacy boundary enforced: Super Admin queries aggregates, counts, billing ledger, and backup metadata only. No lender loan formulas or borrower PII exist in this codebase.
            </span>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
