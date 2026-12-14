import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { Lightbox, LightboxTrigger } from "@/components/editorial/lightbox";
import { MasonryGrid } from "@/components/editorial/masonry-grid";
import { PostCard } from "@/components/editorial/post-card";
import { CollectionTag, PostLabel, SoftwareTag } from "@/components/editorial/tags";
import { CollectionsDisclosure, SearchLauncher } from "@/components/site/nav-parts";
import { NewsletterForm, type NewsletterPreview } from "@/components/site/newsletter-form";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { Button, ButtonLink, type ForcedState } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { seedCollections, seedSoftware } from "@/lib/content/seed";
import type { LightboxItem, PostSummary, PostType } from "@/lib/content/types";

import photos from "./preview-photos.json";

/*
 * Component preview: every piece of the editorial system in every state, with
 * stand-in photographs credited below. Not part of the public site: it renders
 * in development, or in production only with PD_COMPONENT_PREVIEW=1.
 */

export const metadata: Metadata = {
  title: "Componentes",
  robots: { index: false, follow: false },
};

type Photo = (typeof photos)[number];

const bySlug = (slug: string): Photo => {
  const p = photos.find((x) => x.slug === slug);
  if (!p) throw new Error(`preview photo ${slug} missing`);
  return p;
};

const asImage = (p: Photo) => ({ src: p.src, width: p.width, height: p.height, alt: p.alt, position: p.position });

const c = (slug: string) => seedCollections.find((x) => x.slug === slug) ?? { slug, name: slug };

/* Example posts. Titles describe the stand-in photographs; nothing here is a real Pienso Diseño story. */
const examples: { photo: string; title: string; type: PostType; collections: string[]; dek?: string; sponsored?: boolean; date: string }[] = [
  { photo: "wood-type", title: "Tipos móviles de madera vistos de cerca", type: "project", collections: ["tipografia", "diseno-grafico"], date: "2026-12-14T09:00:00Z", dek: "Ejemplo de entradilla: dos líneas que dicen de qué va la pieza y por qué merece la mirada." },
  { photo: "silkscreen-prints", title: "Serigrafía en un taller compartido", type: "case_study", collections: ["diseno-grafico", "arte"], date: "2026-12-13T09:00:00Z" },
  { photo: "pencils", title: "Lápices de colores ordenados por tono", type: "roundup", collections: ["ilustracion"], date: "2026-12-12T09:00:00Z", sponsored: true },
  { photo: "open-book", title: "Un libro abierto sobre la mesa de lectura", type: "article", collections: ["diseno-editorial", "libros"], date: "2026-12-11T09:00:00Z" },
  { photo: "glass-facade", title: "Fachada de vidrio y reflejos", type: "interview", collections: ["arquitectura", "fotografia"], date: "2026-12-10T09:00:00Z" },
  { photo: "screen-printing", title: "Pantallas de serigrafía listas para imprimir", type: "tutorial", collections: ["diseno-grafico", "tutoriales"], date: "2026-12-09T09:00:00Z" },
];

const posts: PostSummary[] = examples.map((e) => {
  const p = bySlug(e.photo);
  return {
    slug: `ejemplo-${e.photo}`,
    title: e.title,
    type: e.type,
    dek: e.dek ?? null,
    cover: asImage(p),
    publishedAt: e.date,
    collections: e.collections.map(c),
    credit: `Foto: ${p.author}`,
    sponsored: e.sponsored,
  };
});

const gallery: LightboxItem[] = photos.map((p) => ({
  ...asImage(p),
  caption: p.alt.charAt(0).toUpperCase() + p.alt.slice(1) + ".",
  credit: `${p.author}, ${p.license}`,
}));

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-8 border-t border-rule pt-10">
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function State({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-3">
      <p className="text-sm text-muted">{name}</p>
      {children}
    </div>
  );
}

const buttonStates: { name: string; force?: ForcedState }[] = [
  { name: "Reposo" },
  { name: "Encima", force: "hover" },
  { name: "Foco", force: "focus" },
  { name: "Pulsado", force: "active" },
  { name: "Desactivado", force: "disabled" },
  { name: "Cargando", force: "loading" },
];

const newsletterStates: { name: string; preview?: NewsletterPreview }[] = [
  { name: "Reposo" },
  { name: "Error de validación", preview: "invalid" },
  { name: "Desactivado", preview: "disabled" },
  { name: "Enviando", preview: "sending" },
  { name: "Error del servicio", preview: "error" },
  { name: "Hecho", preview: "done" },
];

const grid = "grid gap-8 grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))]";

export default function ComponentsPreview() {
  if (process.env.NODE_ENV === "production" && process.env.PD_COMPONENT_PREVIEW !== "1") notFound();

  return (
    <>
      <SiteNav collections={seedCollections} />
      <main id="contenido" className="shell grid gap-20 py-16">
        <header className="grid gap-4">
          <h1 className="text-display-s">Componentes</h1>
          <p className="lead text-ink-2">
            Cada pieza del sistema editorial en todos sus estados. Las fotografías son provisionales, con sus créditos al pie.
          </p>
        </header>

        <Section id="botones" title="Botones">
          {(["primary", "quiet"] as const).map((variant) => (
            <div key={variant} className={grid}>
              {buttonStates.map((s) => (
                <State key={s.name} name={`${variant === "primary" ? "Principal" : "Secundario"}: ${s.name.toLowerCase()}`}>
                  <Button variant={variant} forceState={s.force} className="justify-self-start">
                    {s.force === "loading" ? "Enviando" : "Publica tu proyecto"}
                  </Button>
                </State>
              ))}
            </div>
          ))}
          <div className={grid}>
            <State name="Pequeño">
              <Button size="sm" className="justify-self-start">Suscribirme</Button>
            </State>
            <State name="Enlace con aspecto de botón">
              <ButtonLink href="#botones" variant="quiet" className="justify-self-start">
                Ver todas las colecciones
              </ButtonLink>
            </State>
          </div>
        </Section>

        <Section id="campos" title="Campos">
          <div className={grid}>
            <Field id="f-reposo" label="Nombre del estudio" placeholder="Estudio Ejemplo" />
            <Field id="f-encima" label="Encima" forceState="hover" defaultValue="Estudio Ejemplo" />
            <Field id="f-foco" label="Foco" forceState="focus" defaultValue="Estudio Ejemplo" />
            <Field id="f-desactivado" label="Desactivado" forceState="disabled" defaultValue="Estudio Ejemplo" />
            <Field id="f-error" label="Correo de contacto" defaultValue="estudio@" error="Revisa el correo: falta el dominio." />
            <Field id="f-pista" label="Enlace al proyecto" hint="Behance, tu portafolio o la web del cliente." type="url" />
          </div>
        </Section>

        <Section id="boletin" title="Boletín">
          <div className="grid gap-10 min-[60rem]:grid-cols-[repeat(2,minmax(0,1fr))]">
            {newsletterStates.map((s) => (
              <State key={s.name} name={s.name}>
                <NewsletterForm preview={s.preview} />
              </State>
            ))}
          </div>
        </Section>

        <Section id="etiquetas" title="Etiquetas">
          <div className={grid}>
            <State name="Colección">
              <CollectionTag collection={c("branding")} className="justify-self-start" />
            </State>
            <State name="Colección: encima">
              <CollectionTag collection={c("tipografia")} forceState="hover" className="justify-self-start" />
            </State>
            <State name="Colección: foco">
              <CollectionTag collection={c("ilustracion")} forceState="focus" className="justify-self-start" />
            </State>
            <State name="Colección: pulsada">
              <CollectionTag collection={c("packaging")} forceState="active" className="justify-self-start" />
            </State>
          </div>
          <div className={grid}>
            <State name="Programa">
              <div className="flex flex-wrap gap-2">
                {seedSoftware.slice(0, 3).map((s) => (
                  <SoftwareTag key={s.slug} {...s} />
                ))}
              </div>
            </State>
            <State name="Programa: encima, foco, pulsado">
              <div className="flex flex-wrap gap-2">
                <SoftwareTag {...seedSoftware[3]!} forceState="hover" />
                <SoftwareTag {...seedSoftware[4]!} forceState="focus" />
                <SoftwareTag {...seedSoftware[5]!} forceState="active" />
              </div>
            </State>
            <State name="Avisos">
              <div className="flex flex-wrap items-center gap-3">
                <PostLabel tone="disclosure">Patrocinado</PostLabel>
                <PostLabel>Destacado</PostLabel>
              </div>
            </State>
          </div>
        </Section>

        <Section id="tarjetas" title="Tarjetas">
          <State name="Principal">
            <PostCard post={posts[0]!} variant="lead" headingLevel={3} priority />
          </State>
          <div className={grid}>
            <State name="Mosaico">
              <PostCard post={posts[1]!} />
            </State>
            <State name="Encima">
              <PostCard post={posts[2]!} forceState="hover" />
            </State>
            <State name="Foco">
              <PostCard post={posts[3]!} forceState="focus" />
            </State>
            <State name="Pulsada">
              <PostCard post={posts[4]!} forceState="active" />
            </State>
            <State name="Sin imagen">
              <PostCard post={{ ...posts[5]!, cover: null }} />
            </State>
          </div>
          <State name="Índice">
            <ol role="list" className="m-0 grid max-w-[44rem] list-none p-0">
              {posts.slice(0, 4).map((p, i) => (
                <li key={p.slug}>
                  <PostCard post={p} variant="row" index={i + 1} forceState={i === 1 ? "hover" : undefined} />
                </li>
              ))}
            </ol>
          </State>
        </Section>

        <Section id="mosaico" title="Mosaico">
          <MasonryGrid label="Ejemplo de mosaico">
            {[...posts, ...posts.slice(0, 2).map((p) => ({ ...p, slug: `${p.slug}-2` }))].map((p, i) => (
              <PostCard key={p.slug} post={p} priority={i < 2} />
            ))}
          </MasonryGrid>
        </Section>

        <Section id="galeria" title="Galería con visor">
          <p className="max-w-[60ch] text-ink-2">
            Pulsa una imagen para abrir el visor. Flechas para pasar, Inicio y Fin para ir a los extremos, Esc para cerrar.
          </p>
          <ul role="list" className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-4 p-0">
            {gallery.map((item, i) => (
              <li key={item.src}>
                <LightboxTrigger items={gallery} index={i} forceState={i === 1 ? "hover" : i === 2 ? "focus" : undefined}>
                  <span data-slot="galeria" className="block aspect-[3/2]">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      sizes="(min-width: 75rem) 22rem, (min-width: 40rem) 45vw, 100vw"
                      style={{ objectPosition: item.position }}
                    />
                  </span>
                </LightboxTrigger>
              </li>
            ))}
          </ul>
          <Lightbox />
        </Section>

        <Section id="navegacion" title="Navegación">
          <div className={grid}>
            <State name="Colecciones: encima">
              <CollectionsDisclosure collections={seedCollections} forceState="hover" />
            </State>
            <State name="Colecciones: foco">
              <CollectionsDisclosure collections={seedCollections} forceState="focus" />
            </State>
            <State name="Buscar: encima">
              <div>
                <SearchLauncher forceState="hover" />
              </div>
            </State>
            <State name="Buscar: pulsado">
              <div>
                <SearchLauncher forceState="active" />
              </div>
            </State>
          </div>
          <State name="Colecciones: abierto">
            {/* the sheet hangs below its positioned parent, as it does under the bar */}
            <div className="min-h-[30rem] border border-rule">
              <div className="relative border-b border-rule p-2">
                <CollectionsDisclosure collections={seedCollections} defaultOpen />
              </div>
            </div>
          </State>
        </Section>
      </main>

      <SiteFooter
        collections={seedCollections}
        credits={
          <>
            Fotografías provisionales de Wikimedia Commons:{" "}
            {photos.map((p, i) => (
              <span key={p.slug}>
                <a href={p.page} rel="noopener" className="underline">
                  {p.author}
                </a>{" "}
                ({p.license}){i < photos.length - 1 ? ", " : "."}
              </span>
            ))}
          </>
        }
      />
    </>
  );
}
