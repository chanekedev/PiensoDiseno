import type { ReactNode } from "react";

/** The top of a listing page: title, an optional line under it, optional extras. */
export function PageHeader({ title, lead, children }: { title: string; lead?: string | null; children?: ReactNode }) {
  return (
    <header className="grid gap-5 pb-12 pt-12 min-[60rem]:pt-16">
      <h1 className="text-display-s">{title}</h1>
      {lead ? <p className="lead text-ink-2">{lead}</p> : null}
      {children}
    </header>
  );
}
