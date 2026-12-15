import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createStaffClient } from "@/lib/supabase/server";

/**
 * Landing for links in Supabase emails (invite, password recovery). The email
 * templates must point here with the token hash (see the deploy guide):
 *   {{ .SiteURL }}/estudio/confirmar?token_hash={{ .TokenHash }}&type=invite&next=/estudio/clave
 */
const TYPES = new Set<EmailOtpType>(["invite", "recovery", "signup", "magiclink", "email", "email_change"]);

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/estudio";
  const next = nextParam.startsWith("/estudio") && !nextParam.startsWith("//") ? nextParam : "/estudio";

  if (tokenHash && type && TYPES.has(type)) {
    const supabase = await createStaffClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  const failed = new URL("/estudio/acceso", origin);
  failed.searchParams.set("aviso", "enlace-caducado");
  return NextResponse.redirect(failed);
}
