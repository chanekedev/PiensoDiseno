import "server-only";

/**
 * Server-only secrets. Importing this file from a Client Component fails the
 * build (server-only), so the secret key can never reach the browser bundle.
 */
export function supabaseSecretKey(): string {
  const value = process.env.SUPABASE_SECRET_KEY;
  if (!value) {
    throw new Error("Falta la variable de entorno SUPABASE_SECRET_KEY. Revisa .env.local (ver .env.example).");
  }
  return value;
}
