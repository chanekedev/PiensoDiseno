import type { Metadata } from "next";

import { StudioPage } from "@/components/studio/ui";

import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Contraseña" };

/* Landing after an invite or recovery link (see /estudio/confirmar). */
export default function PasswordPage() {
  return (
    <StudioPage title="Elige tu contraseña">
      <div className="grid max-w-[28rem] gap-6">
        <p className="text-ink-2">Usa al menos 10 caracteres. La necesitarás para entrar al estudio.</p>
        <PasswordForm />
      </div>
    </StudioPage>
  );
}
