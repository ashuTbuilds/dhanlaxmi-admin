import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const envConfigured = {
    NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    ADMIN_SESSION_SECRET: Boolean(process.env.ADMIN_SESSION_SECRET),
    ADMIN_EMAIL: Boolean(process.env.ADMIN_EMAIL),
  };

  let supabaseReachable = false;
  let stage2MigrationsReady = false;

  if (envConfigured.NEXT_PUBLIC_SUPABASE_URL && envConfigured.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const service = createSupabaseServiceClient() as any;
      const timeout = <T,>(p: Promise<T>, ms = 2500): Promise<T | null> =>
        Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);

      const custRes = await timeout(service.from("customers").select("id").limit(1));
      if (custRes && typeof custRes === "object" && "error" in custRes) {
        const custErr = (custRes as { error: { code?: string } | null }).error;
        supabaseReachable = !custErr || custErr.code === "PGRST116";
      }

      if (supabaseReachable) {
        const adminRes = await timeout(service.from("platform_admins").select("user_id").limit(1));
        if (adminRes && typeof adminRes === "object" && "error" in adminRes) {
          stage2MigrationsReady = !(adminRes as { error: unknown }).error;
        }
      }
    } catch {
      supabaseReachable = false;
    }
  }

  return NextResponse.json(
    {
      ok: envConfigured.NEXT_PUBLIC_SUPABASE_URL && envConfigured.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      envConfigured,
      supabaseReachable,
      stage2MigrationsReady,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
