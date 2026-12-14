import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Session-aware client for the team studio (/estudio): Server Components,
 * Server Actions and Route Handlers. Reads the auth cookies, so it is
 * request-time only: call it behind a <Suspense> boundary, never inside
 * `'use cache'`. Create one per request.
 */
export async function createStaffClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // src/proxy.ts refreshes the session before the page renders.
        }
      },
    },
  });
}
