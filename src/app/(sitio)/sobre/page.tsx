import type { Metadata } from "next";
import Link from "next/link";

import { ProsePage } from "@/components/site/prose-page";
import { contactEmail } from "@/lib/env";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Sobre nosotros",
  description: "Qué es Pienso Diseño y cómo elegimos lo que publicamos.",
  alternates: { canonical: routes.about },
};

export default function AboutPage() {
  const email = contactEmail();
  return (
    <ProsePage title="Sobre nosotros" lead="Pienso Diseño es una revista de diseño en español: inspiración diaria y el contexto para entenderla.">
      <p>
        Publicamos proyectos de branding, tipografía, diseño editorial, ilustración, 3D, motion, fotografía y diseño
        web, y seguimos de cerca lo que la inteligencia artificial está cambiando en el oficio.
      </p>
      <h2>Cómo elegimos</h2>
      <p>
        Cada publicación pasa por el equipo editorial. Damos el crédito a quien hizo el trabajo, enlazamos a la fuente
        original y nunca publicamos un proyecto sin las imágenes y los nombres que lo acompañan.
      </p>
      <h2>Publica tu proyecto</h2>
      <p>
        Si hiciste algo que merece verse, <Link href={routes.submit}>envíanos tu proyecto</Link>. Lo leemos todo.
      </p>
      {email ? (
        <>
          <h2>Contacto</h2>
          <p>
            Escríbenos a <a href={`mailto:${email}`}>{email}</a>.
          </p>
        </>
      ) : null}
    </ProsePage>
  );
}
