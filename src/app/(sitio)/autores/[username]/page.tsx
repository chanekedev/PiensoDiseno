import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Feed, FeedFallback } from "@/components/feed/feed";
import { getAuthor, getAuthorFeed } from "@/lib/content/queries";
import { routes } from "@/lib/routes";

export async function generateStaticParams() {
  return [{ username: "redaccion" }];
}

export async function generateMetadata({ params }: PageProps<"/autores/[username]">): Promise<Metadata> {
  const { username } = await params;
  const author = await getAuthor(username);
  if (!author) return { title: "Autor" };
  return {
    title: author.displayName,
    description: author.bio ?? `Publicaciones de ${author.displayName} en Pienso Diseño.`,
    alternates: { canonical: routes.author(username) },
  };
}

async function Content({ params }: { params: PageProps<"/autores/[username]">["params"] }) {
  const { username } = await params;
  const author = await getAuthor(username);
  if (!author) notFound();
  const feed = await getAuthorFeed(username, 1);
  return (
    <>
      <header className="grid gap-5 pb-12 pt-12 min-[60rem]:grid-cols-[auto_minmax(0,1fr)] min-[60rem]:items-end min-[60rem]:gap-8 min-[60rem]:pt-16">
        {author.avatar ? (
          <Image src={author.avatar.src} alt="" width={128} height={128} className="size-24 rounded-pill object-cover min-[60rem]:size-32" />
        ) : null}
        <div className="grid gap-4">
          <h1 className="text-display-s">{author.displayName}</h1>
          {author.bio ? <p className="lead text-ink-2">{author.bio}</p> : null}
          {author.links.length ? (
            <ul role="list" className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0">
              {author.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} rel="noopener me" className="underline is-hover:no-underline">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </header>
      <Feed page={{ ...feed, pageCount: 1 }} href={() => routes.author(username)} label={`Publicaciones de ${author.displayName}`} priorityCount={4} />
    </>
  );
}

export default function AuthorPage(props: PageProps<"/autores/[username]">) {
  return (
    <main id="contenido" className="shell pb-8">
      <Suspense fallback={<FeedFallback />}>
        <Content params={props.params} />
      </Suspense>
    </main>
  );
}
