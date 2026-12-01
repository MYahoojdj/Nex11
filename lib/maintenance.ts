import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/**
 * Maintenance mode flag, stored as a row in `platform_settings`.
 *
 * Read from proxy.ts on every page request, so this deliberately avoids the
 * drizzle/postgres-js pool in `lib/db.ts` (a new connection pool per proxy
 * instance, and not usable if the host ever runs the proxy outside Node). It
 * uses one PostgREST call with the service-role key instead — the table is
 * deny-all under RLS, so the publishable key can't read it. Server-only.
 *
 * Fails OPEN: if the read errors or times out the app is treated as live, so a
 * database blip can't lock everyone (superadmin included) out of the site.
 */
export const MAINTENANCE_MODE_KEY = "maintenance_mode";

export function maintenanceResponse() {
  return new NextResponse(
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Maintenance | Nex11</title>
<style>
  body { margin: 0; padding: 1.5rem; min-height: 100dvh; box-sizing: border-box;
    display: grid; place-items: center; background: #0c0d11; color: #f8fafc;
    text-align: center; font: 1rem/1.5 system-ui, sans-serif; }
  main { max-width: 26rem; }
  a { display: inline-block; padding: .6rem 1rem; border-radius: .5rem;
    background: #e0d3ff; color: #231047; font-weight: 600; }
</style>
<main>
  <img src="/brand/logo.svg" alt="Nex11" width="150" height="40">
  <h1>Nex11 is under maintenance</h1>
  <p>Please check back in a few minutes.</p>
  <a href="/">Try again</a>
</main>
</html>`,
    {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "60",
        "X-Nex11-Availability": "maintenance",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}

// Per-instance cache so the proxy isn't a database round-trip per request.
// A flip therefore takes up to this long to reach other server instances.
const CACHE_TTL_MS = 3_000;
const READ_TIMEOUT_MS = 2_000;

let cached: { value: boolean; at: number } | null = null;

export function invalidateMaintenanceCache() {
  cached = null;
}

export async function isMaintenanceMode(): Promise<boolean> {
  const now = Date.now();
  if (cached && now - cached.at < CACHE_TTL_MS) return cached.value;

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data, error } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", MAINTENANCE_MODE_KEY)
      .abortSignal(AbortSignal.timeout(READ_TIMEOUT_MS))
      .maybeSingle();
    if (error) throw error;
    cached = { value: data?.value === true, at: now };
  } catch {
    // Keep serving the last known value if we have one; otherwise fail open.
    cached = { value: cached?.value ?? false, at: now };
  }
  return cached.value;
}
