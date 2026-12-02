"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { z } from "zod";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { APP_COMMIT, APP_VERSION } from "@/config/version";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app.");

interface TotpEnrollmentState {
  factorId: string;
  qrDataUrl: string;
  secret: string;
}

export default function AdminMfaPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verifiedFactorId, setVerifiedFactorId] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState<TotpEnrollmentState | null>(null);
  const [code, setCode] = useState("");
  const [userEmail, setUserEmail] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function initMfa() {
      try {
        const supabase = createSupabaseBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;
        if (!user) {
          window.location.replace("/admin/login");
          return;
        }
        setUserEmail(user.email || "");

        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!active) return;
        if (aal?.currentLevel === "aal2") {
          setRedirecting(true);
          window.location.replace("/admin");
          return;
        }

        const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
        if (!active) return;
        if (factorsError) {
          setErrorMessage(factorsError.message);
          return;
        }

        const existingVerified = (factorsData?.totp || []).find(
          (f) => f.status === "verified"
        );

        if (existingVerified) {
          setVerifiedFactorId(existingVerified.id);
          setEnrollment(null);
          return;
        }

        const staleUnverified = (factorsData?.all || []).filter(
          (f) => f.factor_type === "totp" && f.status !== "verified"
        );
        for (const factor of staleUnverified) {
          await supabase.auth.mfa.unenroll({ factorId: factor.id });
        }

        const { data: enrollData, error: enrollError } = await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "Dhanlaxmi Super Admin",
        });

        if (!active) return;
        if (enrollError || !enrollData) {
          setErrorMessage(enrollError?.message || "Failed to initialize TOTP enrollment.");
          return;
        }

        const qrDataUrl = await QRCode.toDataURL(enrollData.totp.uri, {
          width: 220,
          margin: 2,
        });

        if (!active) return;
        setEnrollment({
          factorId: enrollData.id,
          qrDataUrl,
          secret: enrollData.totp.secret,
        });
      } catch {
        if (active) {
          setErrorMessage("Unable to load MFA status. Refresh to retry.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initMfa();
    return () => {
      active = false;
    };
  }, []);

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage(null);

    const parsed = otpSchema.safeParse(code);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || "Invalid 6-digit code.");
      return;
    }

    const factorId = verifiedFactorId || enrollment?.factorId;
    if (!factorId) {
      setErrorMessage("No TOTP factor available. Reload and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: parsed.data,
      });

      if (error) {
        setErrorMessage(error.message || "Invalid authenticator code.");
        setSubmitting(false);
        return;
      }

      const { data: aalAfter } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalAfter?.currentLevel !== "aal2") {
        setErrorMessage("MFA session did not upgrade to AAL2. Please try a fresh 6-digit code.");
        setSubmitting(false);
        return;
      }

      setRedirecting(true);
      // Full navigation ensures updated AAL2 SSR cookies are sent to /admin on first request.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/admin");
    } catch {
      setErrorMessage("Verification failed due to a network error.");
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    window.location.replace("/admin/login");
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
            <p className="text-xs text-[var(--text-secondary)]">Super Admin MFA</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button type="button" variant="outline" size="icon" onClick={handleSignOut} title="Sign out" aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md my-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <KeyRound className="h-4 w-4 text-[var(--primary-emerald)]" />
              {verifiedFactorId ? "Two-Factor Verification" : "Set Up Authenticator MFA"}
            </CardTitle>
            <CardDescription>
              {userEmail ? `Signed in as ${userEmail}. ` : ""}
              AAL2 TOTP verification is mandatory before accessing the Super Admin console.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-8 text-center text-sm text-[var(--text-secondary)]">
                Checking authenticator status...
              </div>
            ) : (
              <form onSubmit={handleVerify} className="space-y-4" noValidate>
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
                  >
                    {errorMessage}
                  </div>
                )}

                {enrollment && (
                  <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Scan this QR code in Google Authenticator, 1Password, or Apple Passwords, then enter the 6-digit code below.
                    </p>
                    <div className="flex justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={enrollment.qrDataUrl}
                        alt="TOTP MFA QR code"
                        width={220}
                        height={220}
                        className="rounded-lg border border-[var(--border-subtle)] bg-white p-2"
                      />
                    </div>
                    <div className="text-xs">
                      <span className="text-[var(--text-secondary)]">Manual secret: </span>
                      <code className="break-all font-mono font-semibold text-[var(--text-primary)]">
                        {enrollment.secret}
                      </code>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="mfa-code">6-Digit Authenticator Code</Label>
                  <Input
                    id="mfa-code"
                    name="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    className="font-mono tracking-[0.25em] text-center text-base tabular-nums"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    disabled={submitting}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" disabled={submitting || redirecting}>
                  {redirecting
                    ? "Verified! Opening Dashboard..."
                    : submitting
                    ? "Verifying code..."
                    : "Verify & Open Dashboard"}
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
