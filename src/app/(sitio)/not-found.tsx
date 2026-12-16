import Link from "next/link";

import { buttonClass } from "@/components/ui/button";
import { routes } from "@/lib/routes";

/*
 * 404 inside the public site. It renders within (sitio)/layout.tsx, which
 * already draws the nav and footer, so this file brings only the message.
 * The root app/not-found.tsx covers URLs outside this group and adds its own.
 */
export default function SiteNotFound() {
  return (
    <main id="contenido" className="shell grid min-h-[60vh] content-center gap-6 py-24">
      <h1 className="text-display-s">Aquí no hay nada</h1>
      <p className="lead text-ink-2">La página no existe o se ha movido. Puedes buscarla o volver a lo último publicado.</p>
      <div className="flex flex-wrap gap-3">
        <Link href={routes.home} className={buttonClass("primary")}>
          Ir a la portada
        </Link>
        <Link href={routes.search()} className={buttonClass("quiet")}>
          Buscar
        </Link>
      </div>
    </main>
  );
}
