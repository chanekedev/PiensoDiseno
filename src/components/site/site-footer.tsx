import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import type { CollectionRef, SocialLink } from "@/lib/content/types";
import { routes } from "@/lib/routes";

import { NewsletterForm, type NewsletterPreview } from "./newsletter-form";

const footerLink =
  "inline-block py-1 text-md no-underline decoration-1 underline-offset-[0.16em] " +
  "is-hover:underline is-active:text-ink-2 is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

function Column({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <nav aria-label={title} className="grid content-start gap-3">
      <h2 className="text-md">{title}</h2>
      <ul role="list" className="m-0 grid list-none gap-1 p-0">
        {links.map((l) => (
          <li key={l.href}>
            {/^https?:/.test(l.href) ? (
              <a href={l.href} className={footerLink} rel="noopener">
                {l.label}
              </a>
            ) : (
              <Link href={l.href} className={footerLink}>
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Footer: the invitation to send work (the site runs on submissions), the
 * newsletter, an index of collections and site pages, then the mast.
 * `social` renders only when real profiles exist; `credits` carries photo
 * credits for any stand-in imagery on the page.
 */
export function SiteFooter({
  collections,
  social = [],
  newsletterEndpoint,
  newsletterPreview,
  credits,
}: {
  collections: CollectionRef[];
  social?: SocialLink[];
  newsletterEndpoint?: string;
  newsletterPreview?: NewsletterPreview;
  credits?: ReactNode;
}) {
  return (
    <footer className="mt-(--section-gap) border-t border-ink bg-paper">
      <div className="shell grid gap-16 py-16 min-[60rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[60rem]:gap-(--gap-columns) min-[60rem]:py-24">
        <section aria-labelledby="pie-publica" className="grid content-start gap-6">
          <h2 id="pie-publica" className="text-section">
            ¿Hiciste algo que merece verse?
          </h2>
          <p className="lead text-ink-2">
            Envíanos tu proyecto con imágenes y créditos. El equipo editorial lo revisa y te escribe si lo publicamos.
          </p>
          <ButtonLink href={routes.submit} className="justify-self-start">
            Publica tu proyecto
          </ButtonLink>
        </section>
        <section aria-labelledby="pie-boletin" className="grid content-start gap-6">
          <h2 id="pie-boletin" className="text-2xl">
            Boletín
          </h2>
          <p className="max-w-[44ch] text-ink-2">Una selección de lo publicado, en tu correo. Sin nada más.</p>
          <NewsletterForm endpoint={newsletterEndpoint} preview={newsletterPreview} />
        </section>
      </div>

      <div className="shell grid gap-12 border-t border-rule py-12 min-[40rem]:grid-cols-[repeat(2,minmax(0,1fr))] min-[75rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <nav aria-label="Colecciones" className="grid content-start gap-3">
          <h2 className="text-md">Colecciones</h2>
          <ul role="list" className="m-0 grid list-none grid-cols-[repeat(2,minmax(0,1fr))] gap-x-(--gap-columns) gap-y-1 p-0">
            {collections.map((c) => (
              <li key={c.slug}>
                <Link href={routes.collection(c.slug)} className={footerLink}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Column
          title="Pienso Diseño"
          links={[
            { label: "Sobre nosotros", href: routes.about },
            { label: "Publica tu proyecto", href: routes.submit },
            { label: "Publicidad", href: routes.advertising },
            { label: "RSS", href: routes.rss },
            { label: "Privacidad", href: routes.privacy },
          ]}
        />
        {social.length > 0 ? <Column title="Síguenos" links={social} /> : null}
      </div>

      <div className="shell grid gap-6 pb-10">
        <Logo className="w-full max-w-[min(100%,40rem)] h-auto" />
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-t border-rule pt-4 text-sm text-muted">
          <p>© Pienso Diseño</p>
          {credits ? (
            <p data-credits className="max-w-[80ch]">
              {credits}
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
