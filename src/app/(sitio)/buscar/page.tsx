import type { Metadata } from "next";
import { Suspense } from "react";

import { Feed, FeedFallback } from "@/components/feed/feed";
import { parsePage } from "@/components/feed/pagination";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { postTypeLabel } from "@/lib/content/format";
import { getCollections, getSoftware, searchPosts } from "@/lib/content/queries";
import type { PostType } from "@/lib/content/types";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Buscar",
  description: "Busca proyectos, estudios, colecciones y programas en Pienso Diseño.",
  robots: { index: false, follow: true },
};

type Search = PageProps<"/buscar">["searchParams"];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
const isType = (v: string): v is PostType => v in postTypeLabel;

const selectClass = `${inputClass} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' fill='none' stroke='%23212121' stroke-width='1.5'%3E%3Cpath d='m5 8 5 5 5-5'/%3E%3C/svg%3E")] bg-[position:right_12px_center] bg-no-repeat pr-10`;

async function Results({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 120);
  const programa = one(sp.programa);
  const tipoRaw = one(sp.tipo);
  const tipo = isType(tipoRaw) ? tipoRaw : undefined;
  const coleccion = one(sp.coleccion);
  const page = parsePage(sp.pagina) ?? 1;

  const [collections, software] = await Promise.all([getCollections(), getSoftware()]);
  const hasQuery = Boolean(q || programa || tipo || coleccion);
  const results = hasQuery ? await searchPosts({ q, programa, tipo, coleccion, page }) : null;

  const programName = software.find((s) => s.slug === programa)?.name;
  const heading = q ? `Resultados para «${q}»` : programName ? `Hecho con ${programName}` : "Buscar";

  return (
    <>
      <header className="grid gap-8 pb-12 pt-12 min-[60rem]:pt-16">
        <h1 className="text-display-s">{heading}</h1>
        <form role="search" action={routes.search()} method="get" className="grid gap-6">
          <div className="grid gap-2">
            <label htmlFor="buscar-q" className="text-sm font-bold">
              Palabras
            </label>
            <div className="grid gap-3 min-[40rem]:grid-cols-[minmax(0,1fr)_auto]">
              <input
                id="buscar-q"
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Identidad, Figma, tipografía…"
                enterKeyHint="search"
                className={inputClass}
              />
              <Button type="submit">Buscar</Button>
            </div>
          </div>
          <fieldset className="m-0 grid gap-4 border-0 p-0 min-[40rem]:grid-cols-[repeat(3,minmax(0,1fr))]">
            <legend className="visually-hidden">Filtros</legend>
            <div className="grid gap-2">
              <label htmlFor="buscar-coleccion" className="text-sm font-bold">
                Colección
              </label>
              <select id="buscar-coleccion" name="coleccion" defaultValue={coleccion} className={selectClass}>
                <option value="">Todas</option>
                {collections.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <label htmlFor="buscar-programa" className="text-sm font-bold">
                Programa
              </label>
              <select id="buscar-programa" name="programa" defaultValue={programa} className={selectClass}>
                <option value="">Cualquiera</option>
                {software.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <label htmlFor="buscar-tipo" className="text-sm font-bold">
                Tipo
              </label>
              <select id="buscar-tipo" name="tipo" defaultValue={tipo ?? ""} className={selectClass}>
                <option value="">Todos</option>
                {Object.entries(postTypeLabel).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
        </form>
      </header>

      {results ? (
        <section aria-label="Resultados" className="grid gap-8">
          <p role="status" className="text-ink-2">
            {results.items.length === 0
              ? "No encontramos nada con esa búsqueda. Prueba con menos palabras o quita algún filtro."
              : results.pageCount > results.page
                ? `Más de ${results.items.length * results.page} resultados.`
                : `${(results.page - 1) * 24 + results.items.length} ${(results.page - 1) * 24 + results.items.length === 1 ? "resultado" : "resultados"}.`}
          </p>
          {results.items.length ? (
            <Feed
              page={results}
              href={(p) => routes.search({ q, programa, tipo, coleccion, pagina: p })}
              label="Resultados"
              priorityCount={4}
            />
          ) : null}
        </section>
      ) : (
        <p className="text-lg text-ink-2">Escribe una palabra o elige un filtro para empezar.</p>
      )}
    </>
  );
}

export default function SearchPage(props: PageProps<"/buscar">) {
  return (
    <main id="contenido" className="shell pb-8">
      <Suspense fallback={<FeedFallback />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
