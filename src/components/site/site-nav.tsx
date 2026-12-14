import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import type { CollectionRef } from "@/lib/content/types";
import { routes } from "@/lib/routes";

import { CollectionsDisclosure, MobileMenu, SearchLauncher } from "./nav-parts";

export const siteLinks = [
  { label: "Sobre nosotros", href: routes.about },
  { label: "Publicidad", href: routes.advertising },
  { label: "Privacidad", href: routes.privacy },
  { label: "RSS", href: routes.rss },
];

/**
 * Sticky 64px bar on a hairline: the mark and name on the left, the three
 * things a reader does on the right (browse a collection, search, send work).
 * Pages put id="contenido" on their <main> for the skip link.
 */
export function SiteNav({ collections }: { collections: CollectionRef[] }) {
  return (
    <header className="sticky top-0 z-(--z-sticky-nav) border-b border-rule bg-paper">
      <a
        href="#contenido"
        className="absolute left-(--gutter) top-2 z-(--z-tooltip) -translate-y-[200%] rounded-pill bg-ink px-4 py-2 text-paper focus-visible:translate-y-0"
      >
        Saltar al contenido
      </a>
      <div className="shell flex h-16 items-center justify-between gap-6">
        <Link
          href={routes.home}
          className="-ml-1 flex items-center gap-3 rounded-[2px] p-1 no-underline is-hover:opacity-80 is-active:opacity-70 is-focus:outline-2 is-focus:outline-focus"
        >
          <Logo className="h-7 w-auto" />
          <span className="text-lg font-bold leading-none tracking-[-0.01em]">Pienso Diseño</span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 min-[60rem]:flex">
          <CollectionsDisclosure collections={collections} />
          <SearchLauncher />
          <ButtonLink href={routes.submit} variant="quiet" size="sm" className="ml-3">
            Publica tu proyecto
          </ButtonLink>
        </nav>

        <div className="min-[60rem]:hidden">
          <MobileMenu collections={collections} siteLinks={siteLinks} />
        </div>
      </div>
    </header>
  );
}
