import type { Metadata } from "next";
import { Suspense } from "react";

import { FeedFallback } from "@/components/feed/feed";
import { getCollection } from "@/lib/content/queries";
import { seedCollections } from "@/lib/content/seed";
import { routes } from "@/lib/routes";

import { CollectionView } from "./collection-view";

export async function generateStaticParams() {
  return seedCollections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/colecciones/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "Colección" };
  return {
    title: collection.name,
    description: collection.description ?? `Proyectos de ${collection.name.toLowerCase()} publicados en Pienso Diseño.`,
    alternates: { canonical: routes.collection(slug) },
  };
}

async function Content({ params }: { params: PageProps<"/colecciones/[slug]">["params"] }) {
  const { slug } = await params;
  return <CollectionView slug={slug} page={1} />;
}

export default function CollectionPage(props: PageProps<"/colecciones/[slug]">) {
  return (
    <main id="contenido" className="shell pb-8">
      <Suspense fallback={<FeedFallback />}>
        <Content params={props.params} />
      </Suspense>
    </main>
  );
}
