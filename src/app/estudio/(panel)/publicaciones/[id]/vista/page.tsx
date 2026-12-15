import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Lightbox } from "@/components/editorial/lightbox";
import { Blocks, collectImages } from "@/components/reader/blocks";
import { requireRole } from "@/lib/auth/staff";
import { formatDate, postTypeLabel } from "@/lib/content/format";
import { publicUrl } from "@/lib/storage";

import { loadPostForEditing } from "../load";

export const metadata: Metadata = { title: "Vista previa" };

/* How the post will read, before it is public. Same renderer as the site. */
async function Preview({ params }: { params: PageProps<"/estudio/publicaciones/[id]/vista">["params"] }) {
  await requireRole("author");
  const { id } = await params;
  const loaded = await loadPostForEditing(id);
  if (!loaded) notFound();
  const p = loaded.payload;
  const images = collectImages(p.body);
  return (
    <main id="contenido" className="shell pb-24">
      <p role="note" className="sticky top-16 z-(--z-sticky) -mx-(--gutter) bg-ink px-(--gutter) py-2 text-sm text-paper">
        Vista previa: así se leerá. Los cambios sin guardar no aparecen.
      </p>
      <article className="grid gap-12 pt-10">
        <header className="mx-auto grid w-full max-w-[44rem] gap-6">
          <p className="flex flex-wrap gap-x-4 text-sm text-muted">
            <span>{postTypeLabel[p.type]}</span>
            <span>{p.publishedAt ? formatDate(p.publishedAt) : "Sin publicar"}</span>
          </p>
          <h1 className="max-w-none text-display-s">{p.title}</h1>
          {p.dek ? <p className="lead text-ink-2">{p.dek}</p> : null}
          {loaded.author ? <p>Por {loaded.author.display_name || loaded.author.username}</p> : null}
        </header>
        {p.cover ? (
          <Image
            src={publicUrl("editorial", p.cover.path)}
            alt={p.cover.alt}
            width={p.cover.width ?? 1500}
            height={p.cover.height ?? 1000}
            sizes="(min-width: 80rem) 72rem, 100vw"
            className="mx-auto h-auto w-full max-w-[72rem]"
          />
        ) : null}
        <Blocks doc={p.body} images={images} />
      </article>
      <Lightbox />
    </main>
  );
}

export default function PreviewPage(props: PageProps<"/estudio/publicaciones/[id]/vista">) {
  return (
    <Suspense fallback={<div className="shell min-h-[60vh]" aria-busy="true" />}>
      <Preview params={props.params} />
    </Suspense>
  );
}
