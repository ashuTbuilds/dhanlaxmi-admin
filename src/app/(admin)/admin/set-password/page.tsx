"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { KeyRound, ShieldCheck } from "lucide-react";
import { APP_COMMIT, APP_VERSION } from "@/config/version";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(10, "Password must be at least 10 characters.")
      .max(128, "Password must be at most 128 characters."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export default function SetPasswordPage() {
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function hydrateInviteSession() {
      try {
        const supabase = createSupabaseBrowserClient();

        // 1. Handle implicit hash tokens (#access_token=...&refresh_token=...) if present
        if (typeof window !== "undefined" && window.location.hash.includes("access_token=")) {
          const hashParams = new URLSearchParams(window.location.hash.slice(1));
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token");
          if (accessToken && refreshToken) {
            await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
          }
        }

        // 2. Handle token_hash query param (?token_hash=...&type=invite|recovery) if present
        if (typeof window !== "undefined") {
          const qs = new URLSearchParams(window.location.search);
          const tokenHash = qs.get("token_hash");
          const type = qs.get("type");
          if (tokenHash && (type === "invite" || type === "recovery" || type === "magiclink")) {
            await supabase.auth.verifyOtp({
              token_hash: tokenHash,
              type,
            });
          }
        }

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;
        if (user) {
          setHasSession(true);
          setUserEmail(user.email || "");
        } else {
          setHasSession(false);
        }
      } catch {
        if (active) {
          setErrorMessage("Unable to verify invite session. Request a fresh invite link.");
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void hydrateInviteSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage(null);

    const parsed = passwordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || "Invalid password.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });

      if (error) {
        setErrorMessage(error.message || "Failed to save password.");
        return;
      }

      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      // Full navigation ensures fresh SSR auth cookies reach the server without router cache stale redirects.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(aal?.currentLevel === "aal2" ? "/admin" : "/admin/mfa");
    } catch {
      setErrorMessage("Network error while saving password. Please try again.");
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
            <p className="text-xs text-[var(--text-secondary)]">Super Admin Setup</p>
          </div>
        </div>
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <KeyRound className="h-4 w-4 text-[var(--primary-emerald)]" />
              Set Your Admin Password
            </CardTitle>
            <CardDescription>
              {userEmail
                ? `Setting password for ${userEmail}. Next step is TOTP MFA setup.`
                : "Open the invite link from your email to set your password."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {checking ? (
              <div className="py-6 text-center text-sm text-[var(--text-secondary)]">
                Verifying invite session...
              </div>
            ) : !hasSession ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                  Invite session not found or expired. Please open the latest invite link from your email.
                </div>
                <Link
                  href="/admin/login"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--card-surface)] px-4 py-2 text-sm font-medium hover:bg-[var(--mint-surface)]"
                >
                  Back to Sign In
                </Link>
              </div>
            ) : (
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
                  <Label htmlFor="new-password">New Password (min 10 chars)</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Enter a strong password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Saving password..." : "Save Password & Continue to MFA"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <footer className="mx-auto w-full max-w-md text-center text-xs text-[var(--text-secondary)] font-mono tabular-nums">
        Dhanlaxmi Admin · v{APP_VERSION} · {APP_COMMIT}
      </footer>
    </div>
  );
}
