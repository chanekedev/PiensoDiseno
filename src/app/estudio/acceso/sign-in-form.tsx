"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

import { sendReset, signIn, type AuthState } from "./actions";

export function SignInForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"signin" | "reset">("signin");
  const [signInState, signInAction, signingIn] = useActionState<AuthState, FormData>(signIn, null);
  const [resetState, resetAction, resetting] = useActionState<AuthState, FormData>(sendReset, null);

  if (mode === "reset") {
    return (
      <form action={resetAction} className="grid gap-6">
        <Field id="reset-email" name="email" type="email" label="Correo de tu cuenta" autoComplete="email" required error={resetState?.error} />
        {resetState?.notice ? (
          <p role="status" className="border-l-2 border-success pl-4 text-ink-2">
            {resetState.notice}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" loading={resetting} disabled={resetting}>
            Enviar enlace
          </Button>
          <button type="button" className="min-h-11 underline is-hover:no-underline" onClick={() => setMode("signin")}>
            Volver a entrar
          </button>
        </div>
      </form>
    );
  }

  return (
    <form action={signInAction} className="grid gap-6">
      <input type="hidden" name="next" value={next} />
      <Field id="email" name="email" type="email" label="Correo" autoComplete="email" required />
      <Field id="password" name="password" type="password" label="Contraseña" autoComplete="current-password" required />
      {signInState?.error ? (
        <p role="alert" className="text-error">
          {signInState.error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={signingIn} disabled={signingIn}>
          Entrar
        </Button>
        <button type="button" className="min-h-11 underline is-hover:no-underline" onClick={() => setMode("reset")}>
          ¿Olvidaste la contraseña?
        </button>
      </div>
    </form>
  );
}
