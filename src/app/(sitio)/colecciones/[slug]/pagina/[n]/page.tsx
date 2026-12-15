import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { FeedFallback } from "@/components/feed/feed";
import { parsePage } from "@/components/feed/pagination";
import { getCollection } from "@/lib/content/queries";
import { routes } from "@/lib/routes";

import { CollectionView } from "../../collection-view";

export async function generateStaticParams() {
  return [{ slug: "branding", n: "2" }];
}

export async function generateMetadata({ params }: PageProps<"/colecciones/[slug]/pagina/[n]">): Promise<Metadata> {
  const { slug, n } = await params;
  const collection = await getCollection(slug);
  return {
    title: collection ? `${collection.name}, página ${n}` : "Colección",
    alternates: { canonical: `${routes.collection(slug)}/pagina/${n}` },
    robots: { index: false, follow: true },
  };
}

async function Content({ params }: { params: PageProps<"/colecciones/[slug]/pagina/[n]">["params"] }) {
  const { slug, n } = await params;
  const page = parsePage(n);
  if (page === null) notFound();
  if (page === 1) redirect(routes.collection(slug));
  return <CollectionView slug={slug} page={page} />;
}

export default function CollectionPageN(props: PageProps<"/colecciones/[slug]/pagina/[n]">) {
  return (
    <main id="contenido" className="shell pb-8">
      <Suspense fallback={<FeedFallback />}>
        <Content params={props.params} />
      </Suspense>
    </main>
  );
}
