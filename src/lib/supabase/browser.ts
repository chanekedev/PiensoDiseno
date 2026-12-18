"use client";

import { createBrowserClient } from "@supabase/ssr";

import { supabaseUrl } from "@/lib/env";
import type { Database } from "@/types/database";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/**
 * Browser client for the studio's interactive parts (uploader, editor autosave).
 * One instance per tab. Only the publishable key ships to the browser.
 */
export function getBrowserClient() {
  client ??= createBrowserClient<Database>(
    supabaseUrl(),
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
  return client;
}
