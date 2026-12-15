import type { ReactNode } from "react";

import type { Enums } from "@/types/database";

/* Small shared pieces for the studio screens. */

export const postStatusLabel: Record<Enums<"post_status">, string> = {
  draft: "Borrador",
  in_review: "En revisión",
  published: "Publicado",
  archived: "Archivado",
};

export const submissionStatusLabel: Record<Enums<"submission_status">, string> = {
  new: "Nuevo",
  in_review: "En revisión",
  accepted: "Aceptado",
  declined: "Descartado",
  published: "Publicado",
};

/** A status in words, with a filled dot only for the states that need someone. */
export function StatusPill({ children, attention = false }: { children: string; attention?: boolean }) {
  return (
    <span className="inline-flex min-h-7 items-center gap-2 rounded-pill border border-rule px-3 text-sm whitespace-nowrap">
      {attention ? <span aria-hidden className="size-2 rounded-full bg-ink" /> : null}
      {children}
    </span>
  );
}

export function StudioPage({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <main id="contenido" className="shell grid gap-10 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl">{title}</h1>
        {actions}
      </header>
      {children}
    </main>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="border border-dashed border-rule p-8 text-ink-2">{children}</p>;
}

/** "hace 3 h", "hace 2 días": the studio cares about recency, not dates. */
export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  if (s < 60) return "ahora mismo";
  if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  if (s < 86400 * 30) return rtf.format(-Math.round(s / 86400), "day");
  return new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}
