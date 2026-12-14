import "server-only";

import { createClient } from "@supabase/supabase-js";

import { supabasePublishableKey, supabaseUrl } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Cookie-free client for public reads (posts, collections, search).
 *
 * It never touches the session, so it is safe inside `'use cache'` functions:
 * every visitor gets the same anon view that RLS allows, and the result can be
 * prerendered and shared. Invalidate with the tags in `@/lib/cache-tags`.
 */
export function createPublicClient() {
  return createClient<Database>(supabaseUrl(), supabasePublishableKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
