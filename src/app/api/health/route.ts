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
      const { error: custErr } = await service.from("customers").select("id").limit(1);
      supabaseReachable = !custErr || custErr.code === "PGRST116";

      const { error: adminErr } = await service.from("platform_admins").select("user_id").limit(1);
      stage2MigrationsReady = !adminErr;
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
