import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";

export type AdminAuthResult =
  | { status: "unauthenticated" }
  | { status: "mfa_required"; user: User; nextLevel: string | null }
  | { status: "forbidden"; user: User; reason: string }
  | {
      status: "authorized";
      user: User;
      email: string;
      displayName: string;
      migrationsPending: boolean;
    };

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = (error.message || "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("could not find the table");
}

/** Verify current Supabase session, TOTP MFA level (aal2), and platform_admins membership. */
export async function getAdminAuthContext(): Promise<AdminAuthResult> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { status: "unauthenticated" };
  }

  // Check platform_admins authorization before MFA so unauthorized users cannot enroll admin MFA.
  const service = createSupabaseServiceClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: adminRow, error: adminError } = await (service as any)
    .from("platform_admins")
    .select("user_id, email, display_name, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  let migrationsPending = false;
  let displayName = user.email?.split("@")[0] || "Platform Owner";

  if (adminError) {
    if (!isMissingTableError(adminError)) {
      return {
        status: "forbidden",
        user,
        reason: "Unable to verify platform admin permissions.",
      };
    }

    // Stage 1 pre-migration state: platform_admins table not created yet.
    migrationsPending = true;
    const configuredOwnerEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const userEmail = (user.email || "").trim().toLowerCase();

    if (!configuredOwnerEmail || !userEmail || configuredOwnerEmail !== userEmail) {
      return {
        status: "forbidden",
        user,
        reason: "Not authorized as platform owner.",
      };
    }
  } else {
    if (!adminRow || !adminRow.is_active) {
      return {
        status: "forbidden",
        user,
        reason: "Account is not an active Super Admin in platform_admins.",
      };
    }
    displayName = adminRow.display_name || displayName;
  }

  // Enforce TOTP MFA (AAL2)
  const { data: aalData, error: aalError } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  if (aalError || aalData?.currentLevel !== "aal2") {
    return {
      status: "mfa_required",
      user,
      nextLevel: aalData?.nextLevel ?? null,
    };
  }

  return {
    status: "authorized",
    user,
    email: user.email || "",
    displayName,
    migrationsPending,
  };
}

/** Guard Server Components/pages under /admin; redirects when unauthenticated or missing MFA. */
export async function requireSuperAdmin() {
  const ctx = await getAdminAuthContext();

  if (ctx.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (ctx.status === "forbidden") {
    redirect("/admin/login?error=unauthorized");
  }
  if (ctx.status === "mfa_required") {
    redirect("/admin/mfa");
  }

  return ctx;
}
