import type { Metadata } from "next";
import { Suspense } from "react";

import { Empty, StatusPill, StudioPage, timeAgo } from "@/components/studio/ui";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { requireRole } from "@/lib/auth/staff";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Enums } from "@/types/database";

import { setMemberRole } from "./actions";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Equipo" };

const roleLabel: Record<Enums<"app_role">, string> = { author: "Autor", editor: "Editor", admin: "Admin" };

type Member = {
  id: string;
  name: string;
  email: string;
  role: Enums<"app_role"> | null;
  lastSignIn: string | null;
  invitedPending: boolean;
};

async function loadMembers(): Promise<Member[]> {
  const admin = createAdminClient();
  const [{ data: profiles, error }, { data: users }] = await Promise.all([
    admin.from("profiles").select("id, display_name, username, role").order("display_name"),
    admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
  ]);
  if (error) throw new Error(`Supabase (equipo): ${error.message}`);
  const byId = new Map((users?.users ?? []).map((u) => [u.id, u]));
  return (profiles ?? []).map((p) => {
    const u = byId.get(p.id);
    return {
      id: p.id,
      name: p.display_name || p.username,
      email: u?.email ?? "",
      role: p.role,
      lastSignIn: u?.last_sign_in_at ?? null,
      invitedPending: Boolean(u?.invited_at && !u.last_sign_in_at),
    };
  });
}

async function Team() {
  const me = await requireRole("admin");
  const members = await loadMembers();
  const withAccess = members.filter((m) => m.role);
  const without = members.filter((m) => !m.role);

  return (
    <StudioPage title="Equipo">
      <div className="grid gap-12 min-[75rem]:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-labelledby="miembros" className="grid content-start gap-4">
          <h2 id="miembros" className="text-xl">
            Con acceso al estudio
          </h2>
          {withAccess.length ? <MemberList members={withAccess} meId={me.id} /> : <Empty>Todavía no hay nadie con rol.</Empty>}
          {without.length ? (
            <>
              <h2 className="mt-8 text-xl">Sin acceso</h2>
              <p className="text-ink-2">Cuentas que existen pero no ven el estudio: invitaciones antiguas o personas a las que se les quitó el rol.</p>
              <MemberList members={without} meId={me.id} />
            </>
          ) : null}
        </section>

        <section aria-labelledby="invitar" className="grid content-start gap-6 border-t border-rule pt-6 min-[75rem]:border-t-0 min-[75rem]:border-l min-[75rem]:pt-0 min-[75rem]:pl-10">
          <div className="grid gap-2">
            <h2 id="invitar" className="text-xl">
              Invitar a alguien
            </h2>
            <p className="text-ink-2">Le llega un correo con un enlace para elegir su contraseña. El enlace caduca en 24 horas.</p>
          </div>
          <InviteForm />
        </section>
      </div>
    </StudioPage>
  );
}

function MemberList({ members, meId }: { members: Member[]; meId: string }) {
  return (
    <ul className="grid">
      {members.map((m) => (
        <li key={m.id} className="grid gap-3 border-t border-rule py-4 min-[50rem]:grid-cols-[minmax(0,1fr)_auto] min-[50rem]:items-center">
          <div className="grid gap-1">
            <p className="font-bold">
              {m.name}
              {m.id === meId ? <span className="font-normal text-muted"> (tú)</span> : null}
            </p>
            <p className="text-sm text-ink-2">
              {m.email}
              {" "}
              <span className="text-muted">
                {m.invitedPending ? "Invitación sin aceptar" : m.lastSignIn ? `Última entrada ${timeAgo(m.lastSignIn)}` : "Nunca ha entrado"}
              </span>
            </p>
          </div>
          {m.id === meId ? (
            <StatusPill>{m.role ? roleLabel[m.role] : "Sin acceso"}</StatusPill>
          ) : (
            <form action={setMemberRole} className="grid grid-cols-[10rem_auto] items-center gap-2">
              <input type="hidden" name="id" value={m.id} />
              <label htmlFor={`role-${m.id}`} className="visually-hidden">
                Rol de {m.name}
              </label>
              <select id={`role-${m.id}`} name="role" defaultValue={m.role ?? "none"} className={`${inputClass} min-h-10 text-sm`}>
                <option value="author">Autor</option>
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
                <option value="none">Sin acceso</option>
              </select>
              <button type="submit" className={buttonClass("quiet", "sm")}>
                Cambiar
              </button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<div className="shell min-h-[60vh] py-10" aria-busy="true" />}>
      <Team />
    </Suspense>
  );
}
