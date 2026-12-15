import type { ReactNode } from "react";

/** A text page (Sobre, Publicidad, Privacidad): one reading column, plain headings. */
export function ProsePage({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <main id="contenido" className="shell pb-8">
      <article className="mx-auto grid max-w-[44rem] gap-6 pt-12 min-[60rem]:pt-16">
        <h1 className="text-display-s">{title}</h1>
        {lead ? <p className="lead text-ink-2">{lead}</p> : null}
        <div className="grid gap-5 text-lg leading-[1.6] [&_a]:underline [&_h2]:mt-8 [&_h2]:text-2xl [&_li]:pl-1 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-6">
          {children}
        </div>
      </article>
    </main>
  );
}
