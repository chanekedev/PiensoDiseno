import { notFound } from "next/navigation";

import { Feed } from "@/components/feed/feed";
import { PageHeader } from "@/components/feed/page-header";
import { getCollection, getCollectionFeed } from "@/lib/content/queries";
import { routes } from "@/lib/routes";

/** Shared by /colecciones/[slug] and its /pagina/[n] pages. */
export async function CollectionView({ slug, page }: { slug: string; page: number }) {
  const collection = await getCollection(slug);
  if (!collection) notFound();
  const feed = await getCollectionFeed(slug, page);
  if (page > feed.pageCount) notFound();
  return (
    <>
      <PageHeader
        title={collection.name}
        lead={page > 1 ? `Página ${page} de ${feed.pageCount}` : collection.description}
      />
      <Feed
        page={feed}
        href={(p) => routes.collection(slug, p)}
        label={collection.name}
        priorityCount={page === 1 ? 4 : 0}
        empty="Esta colección todavía está vacía."
      />
    </>
  );
}
