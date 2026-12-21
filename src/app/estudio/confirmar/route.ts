import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createStaffClient } from "@/lib/supabase/server";

/**
 * Landing for links in Supabase emails (invite, password recovery). Two link
 * shapes arrive here:
 *  - Our templates (supabase/templates, see the deploy guide) link straight
 *    here with a token hash:
 *      /estudio/confirmar?token_hash={{ .TokenHash }}&type=recovery&next=/estudio/clave
 *  - Supabase's default templates go through Supabase first, which then
 *    redirects here with a one-time `code` (PKCE). The code verifier was stored
 *    in a cookie when this browser asked for the email.
 * Either way, a valid link ends with a session and a redirect to `next`.
 */
const TYPES = new Set<EmailOtpType>(["invite", "recovery", "signup", "magiclink", "email", "email_change"]);

/** Only paths inside the studio are valid places to land. */
function safeNext(value: string | null): string {
  const v = value ?? "/estudio";
  return v.startsWith("/estudio") && !v.startsWith("//") && !v.startsWith("/estudio/acceso") ? v : "/estudio";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  const supabase = await createStaffClient();

  if (tokenHash && type && TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, origin));
    console.error("confirmar/verifyOtp", error.message);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
    console.error("confirmar/exchangeCode", error.message);
  } else if (searchParams.get("error")) {
    // Supabase itself rejected the link (expired or already used) before redirecting here.
    console.error("confirmar/supabase", searchParams.get("error_code") ?? searchParams.get("error"));
  }

  const failed = new URL("/estudio/acceso", origin);
  // A link opened in another browser (no code verifier cookie) is not expired: say so.
  failed.searchParams.set("aviso", code ? "enlace-otro-navegador" : "enlace-caducado");
  return NextResponse.redirect(failed);
}
