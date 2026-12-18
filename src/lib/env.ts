/**
 * Environment access. Values are read lazily so `next build` can run before
 * every variable exists; a missing one fails at the first request that needs it.
 *
 * NEXT_PUBLIC_* names must be written out literally: Next.js inlines them into
 * the client bundle only when it sees `process.env.NEXT_PUBLIC_NAME`.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Revisa .env.local (ver .env.example).`);
  }
  return value;
}

/**
 * Project URL, reduced to its origin (https://xxxx.supabase.co). The dashboard
 * also shows longer forms such as .../rest/v1/, which the Supabase clients
 * would turn into invalid paths, so anything after the host is dropped.
 */
export function supabaseUrl(): string {
  const value = required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL).trim();
  try {
    return new URL(value).origin;
  } catch {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL no es una dirección válida ("${value}"). Debe ser como https://xxxx.supabase.co`,
    );
  }
}

/** Publishable key (sb_publishable_...) or the legacy anon key. Safe in the browser: RLS guards every table. */
export function supabasePublishableKey(): string {
  return required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function siteUrl(): URL {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
}

/**
 * True when the public Supabase variables exist. Public reads return empty
 * results without them, so `next build` and the component preview work on a
 * fresh checkout before a Supabase project is connected.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

/** Public contact address shown on Sobre, Publicidad and Privacidad. Optional. */
export function contactEmail(): string | null {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;
}
