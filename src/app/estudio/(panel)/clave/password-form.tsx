"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

import { updatePassword } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, null);
  return (
    <form action={action} className="grid gap-6">
      <Field id="password" name="password" type="password" label="Contraseña nueva" autoComplete="new-password" minLength={10} required />
      <Field id="confirm" name="confirm" type="password" label="Repítela" autoComplete="new-password" required error={state?.error} />
      <Button type="submit" loading={pending} disabled={pending} className="justify-self-start">
        Guardar contraseña
      </Button>
    </form>
  );
}
