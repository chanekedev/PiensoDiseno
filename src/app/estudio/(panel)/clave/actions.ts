"use server";

import { redirect } from "next/navigation";

import { createStaffClient } from "@/lib/supabase/server";

export async function updatePassword(_prev: { error?: string } | null, formData: FormData): Promise<{ error?: string } | null> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 10) return { error: "Usa al menos 10 caracteres." };
  if (password !== confirm) return { error: "Las dos contraseñas no coinciden." };
  const supabase = await createStaffClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "No se pudo guardar. El enlace pudo caducar: pide uno nuevo desde el acceso." };
  redirect("/estudio");
}
