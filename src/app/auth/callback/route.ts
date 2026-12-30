import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Only ever redirect to a same-site path. A bare "/dashboard"-style check isn't
// enough: "//evil.com" and "/\evil.com" are parsed by browsers as
// protocol-relative URLs to a different host, so both must be rejected too.
function sanitizeNextPath(value: string | null): string {
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  return value;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth-callback-failed`);
}
