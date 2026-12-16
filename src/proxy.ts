import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { isSupabaseConfigured } from "@/lib/env";

/**
 * Runs only on the team studio. It refreshes the Supabase session cookie and
 * sends signed-out visitors to the sign-in page. This is an optimistic check:
 * the real authorization is the role check in `@/lib/auth/staff` and RLS.
 * Public pages never pass through here, so they stay cacheable.
 */
const PUBLIC_PATHS = new Set(["/estudio/acceso", "/estudio/confirmar"]);

export async function proxy(request: NextRequest) {
  // Fresh checkout without Supabase keys: the sign-in page explains what is missing.
  if (!isSupabaseConfigured()) {
    if (PUBLIC_PATHS.has(request.nextUrl.pathname)) return NextResponse.next();
    return NextResponse.redirect(new URL("/estudio/acceso", request.url));
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );

  // getClaims() verifies the JWT; never trust getSession() on the server.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  // Sign-in and the email-link landing must stay reachable while signed out.
  const isPublic = PUBLIC_PATHS.has(request.nextUrl.pathname);

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/estudio/acceso";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/estudio/:path*"],
};
