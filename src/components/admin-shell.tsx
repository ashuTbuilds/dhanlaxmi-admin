"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  CreditCard,
  DatabaseBackup,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  TrendingUp,
  X,
} from "lucide-react";
import { APP_COMMIT, APP_VERSION } from "@/config/version";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AdminShellProps {
  adminEmail: string;
  displayName: string;
  migrationsPending: boolean;
  children: React.ReactNode;
}

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, activeStage: true },
  { href: "/admin/tenants", label: "Tenants", icon: Building2, activeStage: false },
  { href: "/admin/plans", label: "Plans & Billing", icon: CreditCard, activeStage: false },
  { href: "/admin/income", label: "Income Report", icon: TrendingUp, activeStage: false },
  { href: "/admin/backups", label: "Backups", icon: DatabaseBackup, activeStage: false },
  { href: "/admin/audit", label: "Audit Log", icon: Activity, activeStage: false },
];

export function AdminShell({
  adminEmail,
  displayName,
  migrationsPending,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-surface)] text-[var(--text-primary)] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--card-surface)]">
        <div className="flex h-16 items-center gap-3 border-b border-[var(--border-subtle)] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary-emerald)] text-white dark:text-[#041D14]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Dhanlaxmi</p>
            <p className="text-xs text-[var(--text-secondary)]">Super Admin</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            if (!item.activeStage) {
              return (
                <div
                  key={item.href}
                  aria-disabled="true"
                  className="flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] opacity-60"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-wider">Soon</span>
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[var(--mint-surface)] text-[var(--primary-emerald-dark)] border border-[var(--mint-border)] dark:text-emerald-200"
                    : "text-[var(--text-secondary)] hover:bg-[var(--mint-surface)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-4 text-xs text-[var(--text-secondary)] space-y-2">
          <div className="flex items-center justify-between">
            <span>Build v{APP_VERSION}</span>
            <code className="font-mono text-[11px]">{APP_COMMIT}</code>
          </div>
          <p className="truncate" title={adminEmail}>
            {displayName} ({adminEmail})
          </p>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--card-surface)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="lg:hidden"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <div>
              <h1 className="text-base font-semibold tracking-tight sm:text-lg">
                Platform Control Plane
              </h1>
            </div>
            <Badge variant={migrationsPending ? "warning" : "emerald"}>
              {migrationsPending ? "Stage 1 Setup" : "MFA AAL2"}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/admin/set-password"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--card-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--mint-surface)]"
            >
              Change Password
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={handleSignOut}
              disabled={signingOut}
              className="gap-2"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{signingOut ? "Signing out..." : "Sign out"}</span>
            </Button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--card-surface)] p-3 lg:hidden">
            <nav className="space-y-1" aria-label="Mobile navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                if (!item.activeStage) {
                  return (
                    <div
                      key={item.href}
                      className="flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] opacity-60"
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </span>
                      <span className="text-[10px] uppercase">Soon</span>
                    </div>
                  );
                }
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                      isActive
                        ? "bg-[var(--mint-surface)] text-[var(--primary-emerald-dark)] border border-[var(--mint-border)] dark:text-emerald-200"
                        : "text-[var(--text-secondary)]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">{children}</main>

        <footer className="border-t border-[var(--border-subtle)] bg-[var(--card-surface)] px-4 py-3 text-xs text-[var(--text-secondary)] sm:px-6 flex flex-wrap items-center justify-between gap-2">
          <span>Dhanlaxmi Super Admin · Privacy-enforced (aggregates only)</span>
          <span className="font-mono tabular-nums">
            v{APP_VERSION} · commit {APP_COMMIT}
          </span>
        </footer>
      </div>
    </div>
  );
}
