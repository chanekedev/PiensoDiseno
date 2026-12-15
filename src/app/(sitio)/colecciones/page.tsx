import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/feed/page-header";
import { getCollectionCovers, getCollections } from "@/lib/content/queries";
import { seedCollections } from "@/lib/content/seed";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Colecciones",
  description: "Branding, tipografía, ilustración, IA, 3D y más: todo lo publicado, ordenado por disciplina.",
  alternates: { canonical: routes.collections },
};

export default async function CollectionsPage() {
  const [fromDb, covers] = await Promise.all([getCollections(), getCollectionCovers()]);
  const collections = fromDb.length ? fromDb : seedCollections.map((c) => ({ ...c, description: null }));
  return (
    <main id="contenido" className="shell pb-8">
      <PageHeader title="Colecciones" lead="Todo lo publicado, ordenado por disciplina." />
      <ul role="list" className="m-0 grid list-none gap-x-(--gap-columns) gap-y-12 p-0 min-[40rem]:grid-cols-[repeat(2,minmax(0,1fr))] min-[75rem]:grid-cols-[repeat(3,minmax(0,1fr))]">
        {collections.map((c, i) => {
          const cover = covers[c.slug];
          return (
            <li key={c.slug} className="min-w-0">
              <article className="group relative grid gap-3 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-focus">
                <div data-slot="coleccion" className="aspect-[3/2] w-full">
                  {cover ? (
                    <Image
                      src={cover.src}
                      alt=""
                      fill
                      sizes="(min-width: 75rem) 30vw, (min-width: 40rem) 45vw, 100vw"
                      priority={i < 3}
                      placeholder={cover.blurDataURL ? "blur" : "empty"}
                      blurDataURL={cover.blurDataURL ?? undefined}
                    />
                  ) : null}
                </div>
                <h2 className="text-title">
                  <Link
                    href={routes.collection(c.slug)}
                    className="no-underline outline-none after:absolute after:inset-0 after:content-[''] group-hover:underline"
                  >
                    {c.name}
                  </Link>
                </h2>
                {c.description ? <p className="text-ink-2">{c.description}</p> : null}
              </article>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
