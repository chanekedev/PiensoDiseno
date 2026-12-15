import type { Metadata } from "next";
import Link from "next/link";

import { PostCard } from "@/components/editorial/post-card";
import { AdSlot } from "@/components/feed/ad-slot";
import { Feed } from "@/components/feed/feed";
import { getAd, getCollections, getFeatured, getLatest } from "@/lib/content/queries";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/*
 * Home, in the order a reader scans it: the lead story, the next picks beside
 * it, then the newest work as a masonry wall, as Abduzeedo does. Collections
 * close the page as a way in for the reader who did not find their thing.
 */
export default async function Home() {
  const [featured, collections, ad] = await Promise.all([getFeatured(4), getCollections(), getAd("home")]);
  const [lead, ...picks] = featured;
  const latest = await getLatest(1, featured.map((p) => p.slug));

  return (
    <main id="contenido" className="shell grid gap-(--section-gap-s) pb-8 pt-10 min-[60rem]:pt-14">
      <h1 className="visually-hidden">Pienso Diseño: inspiración diaria de diseño</h1>

      {lead ? (
        <section aria-labelledby="destacados" className="grid gap-12">
          <h2 id="destacados" className="visually-hidden">
            Destacados
          </h2>
          <PostCard post={lead} variant="lead" priority />
          {picks.length ? (
            <ul role="list" className="m-0 grid list-none gap-x-(--gap-columns) gap-y-12 p-0 min-[40rem]:grid-cols-[repeat(2,minmax(0,1fr))] min-[75rem]:grid-cols-[repeat(3,minmax(0,1fr))]">
              {picks.map((p) => (
                <li key={p.slug} className="min-w-0">
                  <PostCard post={p} aspect="3 / 2" />
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="lo-ultimo" className="grid gap-10">
        <h2 id="lo-ultimo" className="text-section">
          Lo último
        </h2>
        <Feed
          page={latest}
          href={routes.page}
          label="Lo último"
          priorityCount={lead ? 0 : 4}
          empty="Aún no hay publicaciones. Las primeras llegan muy pronto."
        />
      </section>

      <AdSlot ad={ad} />

      {collections.length ? (
        <section aria-labelledby="colecciones-portada" className="grid gap-8">
          <h2 id="colecciones-portada" className="text-section">
            Explora por colección
          </h2>
          <ul role="list" className="m-0 flex list-none flex-wrap gap-x-8 gap-y-3 p-0">
            {collections.map((c) => (
              <li key={c.slug}>
                <Link
                  href={routes.collection(c.slug)}
                  className="text-title font-bold no-underline decoration-1 underline-offset-[0.14em] is-hover:underline is-active:text-ink-2 is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
