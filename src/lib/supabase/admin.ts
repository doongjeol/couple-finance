import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Bypasses RLS entirely via the Supabase service_role key. This must only ever be
 * called from trusted, non-user-triggered server code (currently: the Discord sync
 * cron route) — never from a server action or anywhere a browser request reaches
 * directly. The `server-only` import makes bundling this into client code a build
 * error rather than a silent leak.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("Supabase service role is not configured");
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
