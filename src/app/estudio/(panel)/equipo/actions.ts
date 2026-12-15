"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/staff";
import { siteUrl } from "@/lib/env";
import { routes } from "@/lib/routes";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Enums } from "@/types/database";

/*
 * Team management. Only admins reach these actions; they use the secret-key
 * client because inviting and reading emails needs the Auth admin API, and
 * because roles are guarded in the database (guard_profile_role) against
 * everyone but admins and the service role.
 */

const ROLES: readonly Enums<"app_role">[] = ["author", "editor", "admin"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type TeamState = { error?: string; notice?: string } | null;

function roleOf(value: FormDataEntryValue | null): Enums<"app_role"> | null {
  return ROLES.includes(value as Enums<"app_role">) ? (value as Enums<"app_role">) : null;
}

export async function inviteMember(_prev: TeamState, formData: FormData): Promise<TeamState> {
  await requireRole("admin");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const role = roleOf(formData.get("role"));
  if (!EMAIL.test(email)) return { error: "Escribe un correo válido." };
  if (!role) return { error: "Elige un rol." };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: name ? { full_name: name } : undefined,
    redirectTo: new URL(`${routes.studio.home}/confirmar?next=${routes.studio.password}`, siteUrl()).toString(),
  });
  if (error || !data.user) {
    if (error?.status === 422 || /already/i.test(error?.message ?? "")) {
      return { error: "Ese correo ya tiene cuenta. Si no ve el estudio, cámbiale el rol en la lista." };
    }
    if (error?.status === 429) return { error: "Supabase limitó el envío de correos. Espera unos minutos o configura el SMTP propio." };
    console.error("inviteMember", error);
    return { error: "No se pudo enviar la invitación." };
  }

  const { error: roleError } = await admin.from("profiles").update({ role }).eq("id", data.user.id);
  if (roleError) {
    console.error("inviteMember/role", roleError);
    return { error: "Se envió la invitación, pero no se pudo asignar el rol. Asígnalo en la lista." };
  }
  revalidatePath(routes.studio.team);
  return { notice: `Invitación enviada a ${email}. El enlace caduca en 24 horas.` };
}

export async function setMemberRole(formData: FormData): Promise<void> {
  const me = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  const value = formData.get("role");
  const role = value === "none" ? null : roleOf(value);
  // Nobody changes their own role here: it is the easiest way to lock everyone out.
  if (!id || id === me.id || (value !== "none" && !role)) return;
  const { error } = await createAdminClient().from("profiles").update({ role }).eq("id", id);
  if (error) console.error("setMemberRole", error);
  revalidatePath(routes.studio.team);
}
