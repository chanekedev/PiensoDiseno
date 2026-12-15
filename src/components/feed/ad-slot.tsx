import Image from "next/image";

import type { AdPlacement } from "@/lib/content/queries";

/**
 * A sold placement, always labelled "Publicidad" in words. Links carry
 * rel="sponsored" so search engines do not read them as editorial links.
 */
export function AdSlot({ ad }: { ad: AdPlacement | null }) {
  if (!ad) return null;
  return (
    <aside aria-label="Publicidad" className="grid gap-3 border-y border-rule py-6">
      <p className="text-sm text-muted">Publicidad{ad.sponsor ? `: ${ad.sponsor}` : ""}</p>
      <a
        href={ad.href}
        rel="sponsored noopener"
        target="_blank"
        className="group grid gap-4 no-underline min-[60rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[60rem]:items-center is-focus:outline-2 is-focus:outline-offset-4 is-focus:outline-focus"
      >
        <span data-slot="anuncio" className="block aspect-[3/2]">
          <Image src={ad.image.src} alt={ad.image.alt} fill sizes="(min-width: 60rem) 50vw, 100vw" />
        </span>
        <span className="grid gap-2">
          {ad.headline ? <span className="text-title font-bold group-hover:underline">{ad.headline}</span> : null}
          {ad.body ? <span className="text-ink-2">{ad.body}</span> : null}
        </span>
      </a>
    </aside>
  );
}
