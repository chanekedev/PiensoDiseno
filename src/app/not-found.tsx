import Link from "next/link";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { buttonClass } from "@/components/ui/button";
import { getCollections } from "@/lib/content/queries";
import { seedCollections } from "@/lib/content/seed";
import { routes } from "@/lib/routes";

export default async function NotFound() {
  const fromDb = await getCollections();
  const collections = fromDb.length ? fromDb.map(({ slug, name }) => ({ slug, name })) : seedCollections;
  return (
    <>
      <SiteNav collections={collections} />
      <main id="contenido" className="shell grid min-h-[60vh] content-center gap-6 py-24">
        <h1 className="text-display-s">Aquí no hay nada</h1>
        <p className="lead text-ink-2">
          La página no existe o se ha movido. Puedes buscarla o volver a lo último publicado.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={routes.home} className={buttonClass("primary")}>
            Ir a la portada
          </Link>
          <Link href={routes.search()} className={buttonClass("quiet")}>
            Buscar
          </Link>
        </div>
      </main>
      <SiteFooter collections={collections} />
    </>
  );
}
