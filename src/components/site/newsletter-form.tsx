"use client";

import { useId, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";

type Status = "idle" | "sending" | "done" | "error";

/** Preview hook for /componentes: show a status without submitting. */
export type NewsletterPreview = Status | "invalid" | "disabled";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/*
 * Newsletter sign-up. The provider is wired in step 5 (endpoint prop). Until
 * then the form validates, and on submit says plainly that sign-up is not open
 * yet, rather than pretending to subscribe anyone.
 */
export function NewsletterForm({ endpoint, preview }: { endpoint?: string; preview?: NewsletterPreview }) {
  const id = useId();
  const [status, setStatus] = useState<Status>(
    preview && preview !== "invalid" && preview !== "disabled" ? preview : "idle",
  );
  const [error, setError] = useState<string | null>(
    preview === "invalid" ? "Revisa el correo: falta la @ o el dominio." : null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const disabled = preview === "disabled";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!emailPattern.test(email)) {
      setError("Revisa el correo: falta la @ o el dominio.");
      return;
    }
    setError(null);
    if (!endpoint) {
      setStatus("error");
      setMessage("Las suscripciones abren muy pronto. Mientras tanto, sigue lo publicado por RSS.");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("done");
    } catch {
      setStatus("error");
      setMessage("No pudimos guardar tu correo. Inténtalo otra vez en un momento.");
    }
  }

  if (status === "done") {
    return (
      <p role="status" className="max-w-[44ch] border-l-2 border-success pl-4 text-md">
        Te hemos enviado un correo para confirmar la suscripción. Abre el enlace y listo.
      </p>
    );
  }

  const errorId = `${id}-error`;
  const statusId = `${id}-status`;
  const shownMessage =
    message ?? (preview === "error" ? "No pudimos guardar tu correo. Inténtalo otra vez en un momento." : null);

  return (
    <form noValidate onSubmit={onSubmit} className="grid max-w-[34rem] gap-3" data-endpoint={endpoint ?? ""}>
      <label htmlFor={id} className="text-sm font-bold">
        Tu correo electrónico
      </label>
      <div className="grid gap-3 min-[40rem]:grid-cols-[minmax(0,1fr)_auto]">
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          disabled={disabled}
          className={inputClass}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error ? errorId : null, shownMessage ? statusId : null].filter(Boolean).join(" ") || undefined}
          onInput={() => error && setError(null)}
        />
        <Button type="submit" loading={status === "sending"} disabled={disabled || status === "sending"}>
          {status === "sending" ? "Enviando" : "Suscribirme"}
        </Button>
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-error">
          {error}
        </p>
      ) : null}
      {shownMessage ? (
        <p id={statusId} role="status" className="text-sm text-ink-2">
          {shownMessage}
        </p>
      ) : null}
    </form>
  );
}
