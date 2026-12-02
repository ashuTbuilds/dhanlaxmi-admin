import { createSupabaseServiceClient } from "@/lib/supabase/server";

export interface DashboardSnapshot {
  migrationsPending: boolean;
  totalTenants: number;
  activeTenants: number;
  trialTenants: number;
  suspendedTenants: number;
  mrrPaise: number;
  collectedThisMonthPaise: number;
  pendingDuesPaise: number;
  churnCount: number;
  recentTenants: Array<{
    id: string;
    name: string;
    status: string;
    createdAt: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    createdAt: string;
  }>;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = (error.message || "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("could not find the table");
}

function getCurrentBillingMonthIST(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${y}-${m}`;
}

/**
 * Load real platform KPI aggregates from Supabase.
 * Never returns mock data; returns zeroed empty states if tables are empty or Stage 2 SQL is pending.
 */
export async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  const empty: DashboardSnapshot = {
    migrationsPending: true,
    totalTenants: 0,
    activeTenants: 0,
    trialTenants: 0,
    suspendedTenants: 0,
    mrrPaise: 0,
    collectedThisMonthPaise: 0,
    pendingDuesPaise: 0,
    churnCount: 0,
    recentTenants: [],
    recentAuditLogs: [],
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const service = createSupabaseServiceClient() as any;

  const { data: tenantsData, error: tenantsError } = await service
    .from("tenants")
    .select("id, name, status, is_test, created_at")
    .eq("is_test", false)
    .neq("status", "deleted")
    .order("created_at", { ascending: false });

  if (tenantsError) {
    if (isMissingTableError(tenantsError)) {
      return empty;
    }
    throw new Error(`Failed loading tenants: ${tenantsError.message}`);
  }

  const tenants: Array<{ id: string; name: string; status: string; created_at: string }> =
    tenantsData || [];

  const totalTenants = tenants.length;
  const activeTenants = tenants.filter((t) => t.status === "active").length;
  const trialTenants = tenants.filter((t) => t.status === "trial").length;
  const suspendedTenants = tenants.filter((t) => t.status === "suspended").length;

  const { data: subsData } = await service
    .from("subscriptions")
    .select("tenant_id, billing_cycle, status, plan_id, plans(monthly_price_paise, yearly_price_paise)");

  const prodTenantIds = new Set(tenants.map((t) => t.id));
  let mrrPaise = 0;
  let pendingDuesPaise = 0;
  let churnCount = 0;

  for (const sub of subsData || []) {
    if (!prodTenantIds.has(sub.tenant_id)) continue;
    const plan = Array.isArray(sub.plans) ? sub.plans[0] : sub.plans;
    const monthlyEquivalent =
      sub.billing_cycle === "yearly"
        ? Math.floor((Number(plan?.yearly_price_paise) || 0) / 12)
        : Number(plan?.monthly_price_paise) || 0;

    if (sub.status === "active") {
      mrrPaise += monthlyEquivalent;
    } else if (sub.status === "past_due") {
      pendingDuesPaise += monthlyEquivalent;
    } else if (sub.status === "cancelled") {
      churnCount += 1;
    }
  }

  const currentMonth = getCurrentBillingMonthIST();
  const { data: paymentsData } = await service
    .from("subscription_payments")
    .select("tenant_id, amount_paise, billing_month")
    .eq("billing_month", currentMonth);

  let collectedThisMonthPaise = 0;
  for (const p of paymentsData || []) {
    if (!prodTenantIds.has(p.tenant_id)) continue;
    collectedThisMonthPaise += Number(p.amount_paise) || 0;
  }

  const { data: auditData } = await service
    .from("platform_audit_log")
    .select("id, action, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  return {
    migrationsPending: false,
    totalTenants,
    activeTenants,
    trialTenants,
    suspendedTenants,
    mrrPaise,
    collectedThisMonthPaise,
    pendingDuesPaise,
    churnCount,
    recentTenants: tenants.slice(0, 5).map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
      createdAt: t.created_at,
    })),
    recentAuditLogs: (auditData || []).map(
      (a: { id: string; action: string; created_at: string }) => ({
        id: a.id,
        action: a.action,
        createdAt: a.created_at,
      })
    ),
  };
}
