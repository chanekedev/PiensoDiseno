import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Feed, FeedFallback } from "@/components/feed/feed";
import { PageHeader } from "@/components/feed/page-header";
import { parsePage } from "@/components/feed/pagination";
import { getFeatured, getLatest } from "@/lib/content/queries";
import { routes } from "@/lib/routes";

export async function generateStaticParams() {
  return [{ n: "2" }];
}

export async function generateMetadata({ params }: PageProps<"/pagina/[n]">): Promise<Metadata> {
  const { n } = await params;
  return { title: `Lo último, página ${n}`, alternates: { canonical: `/pagina/${n}` }, robots: { index: false, follow: true } };
}

async function Content({ params }: { params: PageProps<"/pagina/[n]">["params"] }) {
  const { n } = await params;
  const page = parsePage(n);
  if (page === null) notFound();
  if (page === 1) redirect(routes.home);
  // Page 1 left the featured posts out; keep the same list so pages line up.
  const featured = await getFeatured(4);
  const latest = await getLatest(page, featured.map((p) => p.slug));
  if (page > latest.pageCount) notFound();
  return (
    <>
      <PageHeader title="Lo último" lead={`Página ${page} de ${latest.pageCount}`} />
      <Feed page={latest} href={routes.page} label="Lo último" />
    </>
  );
}

export default function LatestPage(props: PageProps<"/pagina/[n]">) {
  return (
    <main id="contenido" className="shell pb-8">
      <Suspense fallback={<FeedFallback />}>
        <Content params={props.params} />
      </Suspense>
    </main>
  );
}
