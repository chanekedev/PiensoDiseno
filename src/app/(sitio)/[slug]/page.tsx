import { Download, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Lightbox } from "@/components/editorial/lightbox";
import { PostCard } from "@/components/editorial/post-card";
import { CollectionTag, PostLabel, SoftwareTag } from "@/components/editorial/tags";
import { AdSlot } from "@/components/feed/ad-slot";
import { Blocks, collectImages } from "@/components/reader/blocks";
import { buttonClass } from "@/components/ui/button";
import { formatBytes, formatDate, postTypeLabel } from "@/lib/content/format";
import { getAd, getPost, getRecentSlugs, getRelated } from "@/lib/content/queries";
import type { PostDetail } from "@/lib/content/types";
import { siteUrl } from "@/lib/env";
import { reservedSlugs, routes } from "@/lib/routes";

/* Posts live at the root: /<slug>. Reserved section names never reach here
 * (their own routes win), and the database refuses them as slugs. */

export async function generateStaticParams() {
  const slugs = await getRecentSlugs(20);
  // Cache Components needs at least one value; an unknown slug renders a 404.
  return (slugs.length ? slugs : ["__sin-publicaciones__"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "No encontrado", robots: { index: false } };
  const description = post.seo.description ?? post.dek ?? undefined;
  const image = post.seo.image;
  return {
    title: post.seo.title ?? post.title,
    description,
    alternates: { canonical: post.seo.canonical ?? routes.post(post.slug) },
    robots: post.seo.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "article",
      title: post.seo.title ?? post.title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: post.author ? [post.author.displayName] : undefined,
      images: image ? [{ url: image.src, width: image.width, height: image.height, alt: image.alt }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary" },
  };
}

function jsonLd(post: PostDetail) {
  const url = new URL(routes.post(post.slug), siteUrl()).toString();
  const data = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.dek ?? undefined,
    image: post.cover ? [post.cover.src] : undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: post.author
      ? { "@type": "Person", name: post.author.displayName, url: new URL(routes.author(post.author.username), siteUrl()).toString() }
      : undefined,
    publisher: { "@type": "Organization", name: "Pienso Diseño" },
    mainEntityOfPage: url,
  };
  // Escape "<" so a title can never close the script element.
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

async function Article({ params }: { params: PageProps<"/[slug]">["params"] }) {
  const { slug } = await params;
  if ((reservedSlugs as readonly string[]).includes(slug)) notFound();
  const post = await getPost(slug);
  if (!post) notFound();

  const images = collectImages(post.body);
  const firstBlock = post.body.content?.[0];
  const bodyOpensWithCover =
    firstBlock?.type === "image" && post.cover !== null && images[0]?.src === post.cover.src;
  const [related, ad] = await Promise.all([getRelated(post.slug, post.collections[0]?.slug, 4), getAd("article")]);

  return (
    <>
      <article className="grid gap-12 pt-10 min-[60rem]:pt-16">
        <header className="mx-auto grid w-full max-w-[44rem] gap-6">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            {post.sponsored ? <PostLabel tone="disclosure">Patrocinado</PostLabel> : null}
            <span>{postTypeLabel[post.type]}</span>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            <span>Lectura de {post.readingMinutes} min</span>
          </p>
          <h1 className="max-w-none text-display-s">{post.title}</h1>
          {post.dek ? <p className="lead max-w-[44rem] text-ink-2">{post.dek}</p> : null}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {post.author ? (
              <p className="text-md">
                Por{" "}
                <Link href={routes.author(post.author.username)} className="font-bold underline decoration-1 underline-offset-[0.16em] is-hover:no-underline">
                  {post.author.displayName}
                </Link>
              </p>
            ) : null}
            {post.collections.length ? (
              <ul role="list" className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
                {post.collections.map((c) => (
                  <li key={c.slug}>
                    <CollectionTag collection={c} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {post.sponsor ? (
            <p className="max-w-[44rem] border-l-2 border-ink pl-4 text-sm text-ink-2">
              Publicación patrocinada por{" "}
              <a href={post.sponsor.url} rel="sponsored noopener" className="underline">
                {post.sponsor.name}
              </a>
              . El contenido lo decide el equipo editorial.
            </p>
          ) : null}
        </header>

        {post.cover && !bodyOpensWithCover ? (
          <figure className="mx-auto m-0 w-full max-w-[72rem]">
            <Image
              src={post.cover.src}
              alt={post.cover.alt}
              width={post.cover.width}
              height={post.cover.height}
              priority
              sizes="(min-width: 80rem) 72rem, 100vw"
              placeholder={post.cover.blurDataURL ? "blur" : "empty"}
              blurDataURL={post.cover.blurDataURL ?? undefined}
              className="h-auto w-full"
            />
          </figure>
        ) : null}

        <Blocks doc={post.body} images={images} />

        <footer className="mx-auto grid w-full max-w-[44rem] gap-10 border-t border-rule pt-10">
          {post.source ? (
            <a href={post.source.url} rel="noopener" target="_blank" className={`${buttonClass("primary")} justify-self-start`}>
              {post.source.name ? `Ver el proyecto completo en ${post.source.name}` : "Ver el proyecto completo"}
              <ExternalLink aria-hidden size={18} strokeWidth={1.5} />
              <span className="visually-hidden">(se abre en otra pestaña)</span>
            </a>
          ) : null}

          {post.credits.length ? (
            <section aria-labelledby="creditos" className="grid gap-4">
              <h2 id="creditos" className="text-xl">
                Créditos
              </h2>
              <dl className="m-0 grid gap-3">
                {post.credits.map((c) => (
                  <div key={`${c.name}-${c.role}`} className="grid gap-1 min-[40rem]:grid-cols-[12rem_minmax(0,1fr)] min-[40rem]:gap-4">
                    <dt className="text-muted">{c.role ?? "Autoría"}</dt>
                    <dd className="m-0 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="font-bold">{c.name}</span>
                      {c.links.map((l) => (
                        <a key={l.href} href={l.href} rel="noopener" className="text-sm underline is-hover:no-underline">
                          {l.label}
                        </a>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {post.software.length ? (
            <section aria-labelledby="programas" className="grid gap-4">
              <h2 id="programas" className="text-xl">
                Hecho con
              </h2>
              <ul role="list" className="m-0 flex list-none flex-wrap gap-2 p-0">
                {post.software.map((s) => (
                  <li key={s.slug}>
                    <SoftwareTag {...s} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {post.attachments.length ? (
            <section aria-labelledby="descargas" className="grid gap-4">
              <h2 id="descargas" className="text-xl">
                Descargas
              </h2>
              <ul role="list" className="m-0 grid list-none gap-3 p-0">
                {post.attachments.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 border border-rule p-4">
                    <div className="grid gap-1">
                      <span className="font-bold">{a.fileName}</span>
                      {a.description || a.sizeBytes ? (
                        <span className="text-sm text-muted">{[a.description, formatBytes(a.sizeBytes)].filter(Boolean).join(", ")}</span>
                      ) : null}
                    </div>
                    <a href={routes.download(a.id)} className={buttonClass("quiet", "sm")} download>
                      <Download aria-hidden size={16} strokeWidth={1.5} />
                      Descargar
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </footer>
      </article>

      {ad ? (
        <div className="mx-auto mt-(--section-gap-s) w-full max-w-[72rem]">
          <AdSlot ad={ad} />
        </div>
      ) : null}

      {related.length ? (
        <section aria-labelledby="relacionados" className="mt-(--section-gap-s) grid gap-8 border-t border-rule pt-10">
          <h2 id="relacionados" className="text-section">
            {post.collections[0] ? `Más de ${post.collections[0].name}` : "Sigue mirando"}
          </h2>
          <ul role="list" className="m-0 grid list-none gap-x-(--gap-columns) gap-y-12 p-0 min-[40rem]:grid-cols-[repeat(2,minmax(0,1fr))] min-[75rem]:grid-cols-[repeat(4,minmax(0,1fr))]">
            {related.map((p) => (
              <li key={p.slug} className="min-w-0">
                <PostCard post={p} aspect="4 / 3" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Lightbox />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(post)} />
    </>
  );
}

export default function PostPage(props: PageProps<"/[slug]">) {
  return (
    <main id="contenido" className="shell pb-8">
      <Suspense fallback={<div aria-busy="true" aria-label="Cargando publicación" className="min-h-[80vh]" />}>
        <Article params={props.params} />
      </Suspense>
    </main>
  );
}
