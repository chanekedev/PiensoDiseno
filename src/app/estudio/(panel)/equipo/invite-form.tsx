"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";

import { inviteMember } from "./actions";

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, null);
  return (
    <form action={action} className="grid content-start gap-6">
      <Field id="invite-email" name="email" type="email" label="Correo" autoComplete="off" required />
      <Field id="invite-name" name="name" label="Nombre" hint="Como aparecerá en sus artículos. Puede cambiarlo después." />
      <div className="grid gap-2">
        <label htmlFor="invite-role" className="text-sm font-bold">
          Rol
        </label>
        <select id="invite-role" name="role" defaultValue="author" className={inputClass}>
          <option value="author">Autor: escribe y envía a revisión</option>
          <option value="editor">Editor: publica y revisa envíos</option>
          <option value="admin">Admin: además, gestiona el equipo</option>
        </select>
      </div>
      {state?.error ? (
        <p role="alert" className="border-l-2 border-error pl-4">
          {state.error}
        </p>
      ) : null}
      {state?.notice ? (
        <p role="status" className="border-l-2 border-ink pl-4">
          {state.notice}
        </p>
      ) : null}
      <Button type="submit" loading={pending} disabled={pending} className="justify-self-start">
        Enviar invitación
      </Button>
    </form>
  );
}
