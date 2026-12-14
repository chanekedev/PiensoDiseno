import "server-only";

import { createClient } from "@supabase/supabase-js";

import { supabaseUrl } from "@/lib/env";
import { supabaseSecretKey } from "@/lib/env.server";
import type { Database } from "@/types/database";

/**
 * Secret-key client. It bypasses RLS, so it is used only by server routes that
 * have already validated their input:
 *  - the "Publica tu proyecto" form (insert submission, signed upload URLs)
 *  - newsletter sign-up and confirmation
 * Never import it from a page that renders user-controlled queries.
 */
export function createAdminClient() {
  return createClient<Database>(supabaseUrl(), supabaseSecretKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
