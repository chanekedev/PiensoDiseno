import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import { createStaffClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

export type StaffRole = Enums<"app_role">;

export type StaffMember = {
  id: string;
  displayName: string;
  username: string;
  role: StaffRole;
};

const RANK: Record<StaffRole, number> = { author: 1, editor: 2, admin: 3 };

/**
 * Data Access Layer for the studio. Verifies the session (getClaims checks
 * the JWT) and reads the profile once per request. Returns null for visitors
 * and for accounts without a role. Request-time: call behind <Suspense>.
 */
export const getStaffMember = cache(async (): Promise<StaffMember | null> => {
  // The Supabase client and getClaims() read the clock (token expiry): request time only.
  await io();
  const supabase = await createStaffClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, username, role")
    .eq("id", userId)
    .maybeSingle();

  if (!profile?.role) return null;

  return {
    id: profile.id,
    displayName: profile.display_name || profile.username,
    username: profile.username,
    role: profile.role,
  };
});

export function hasRole(member: StaffMember, min: StaffRole): boolean {
  return RANK[member.role] >= RANK[min];
}

/** Use at the top of every studio page and Server Action. */
export async function requireRole(min: StaffRole): Promise<StaffMember> {
  const member = await getStaffMember();
  if (!member) redirect("/estudio/acceso");
  if (!hasRole(member, min)) redirect("/estudio?aviso=sin-permiso");
  return member;
}
