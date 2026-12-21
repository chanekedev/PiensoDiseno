"use server";

import { redirect } from "next/navigation";

import { siteUrl } from "@/lib/env";
import { createStaffClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; notice?: string } | null;

/** Only paths inside the studio are valid places to return to. */
function safeNext(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/estudio") && !v.startsWith("//") && !v.startsWith("/estudio/acceso") ? v : "/estudio";
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Escribe tu correo y tu contraseña." };

  const supabase = await createStaffClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "El correo o la contraseña no coinciden." };
  redirect(safeNext(formData.get("next")));
}

export async function sendReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Escribe el correo de tu cuenta." };
  const supabase = await createStaffClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: new URL("/estudio/confirmar?next=/estudio/clave", siteUrl()).toString(),
  });
  // A send limit applies to every address alike, so saying so reveals nothing about accounts.
  if (error && (error.status === 429 || error.code === "over_email_send_rate_limit")) {
    return {
      error:
        "Se alcanzó el límite de correos por hora. Espera un rato y vuelve a intentarlo (o pide a una persona administradora que te cambie la contraseña).",
    };
  }
  if (error) console.error("sendReset", error.status, error.code);
  // Same answer whether or not the account exists.
  return { notice: "Si ese correo tiene cuenta, te llegará un enlace para elegir una contraseña nueva." };
}

export async function signOut(): Promise<void> {
  const supabase = await createStaffClient();
  await supabase.auth.signOut();
  redirect("/estudio/acceso");
}
