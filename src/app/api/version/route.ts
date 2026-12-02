import { NextResponse } from "next/server";
import { APP_COMMIT, APP_NAME, APP_VERSION } from "@/config/version";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const commitHash = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || APP_COMMIT;

  return NextResponse.json(
    {
      version: APP_VERSION,
      commit: commitHash,
      buildTime: new Date().toISOString(),
      appName: APP_NAME,
      environment: process.env.NODE_ENV || "production",
      vercelEnv: process.env.VERCEL_ENV || "development",
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );
}
