"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { Lock, ShieldCheck } from "lucide-react";
import { APP_COMMIT, APP_VERSION } from "@/config/version";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

function LoginForm() {
  const searchParams = useSearchParams();
  const errParam = searchParams.get("error");
  const initialError =
    errParam === "unauthorized"
      ? "This account is not authorized as a Super Admin."
      : errParam === "invite_link_invalid"
      ? "Invite link is invalid or expired. Please request a fresh invite."
      : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || "Invalid credentials.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setErrorMessage(error.message || "Sign-in failed.");
        setSubmitting(false);
        return;
      }

      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      // Full navigation ensures fresh SSR auth cookies reach the server without router cache stale redirects.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(aal?.currentLevel === "aal2" ? "/admin" : "/admin/mfa");
    } catch {
      setErrorMessage("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-surface)] flex flex-col justify-between px-4 py-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary-emerald)] text-white dark:text-[#041D14]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Dhanlaxmi</p>
            <p className="text-xs text-[var(--text-secondary)]">Super Admin</p>
          </div>
        </div>
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lock className="h-4 w-4 text-[var(--primary-emerald)]" />
              Super Admin Sign In
            </CardTitle>
            <CardDescription>
              Restricted to platform owners added via SQL. TOTP MFA verification is required after sign-in.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
                >
                  {errorMessage}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="admin-email">Admin Email</Label>
                <Input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="owner@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-password">Password</Label>
                <Input
                  id="admin-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Verifying..." : "Continue to MFA"}
              </Button>
            </form>

            <p className="mt-4 text-xs text-[var(--text-secondary)]">
              No public signup exists. Platform admin access is provisioned exclusively via Supabase SQL.
            </p>
          </CardContent>
        </Card>
      </div>

      <footer className="mx-auto w-full max-w-md text-center text-xs text-[var(--text-secondary)] font-mono tabular-nums">
        Dhanlaxmi Admin · v{APP_VERSION} · {APP_COMMIT}
      </footer>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-surface)] flex items-center justify-center text-sm text-[var(--text-secondary)]">
          Loading sign-in...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
