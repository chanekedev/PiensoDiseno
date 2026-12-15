import type { Metadata } from "next";

import { ProsePage } from "@/components/site/prose-page";
import { contactEmail } from "@/lib/env";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Publicidad",
  description: "Publicaciones patrocinadas y espacios publicitarios en Pienso Diseño.",
  alternates: { canonical: routes.advertising },
};

export default function AdvertisingPage() {
  const email = contactEmail();
  return (
    <ProsePage title="Publicidad" lead="Dos formas de llegar a quien diseña: una publicación patrocinada o un espacio en la portada y los artículos.">
      <h2>Publicaciones patrocinadas</h2>
      <p>
        Contamos tu proyecto, producto o herramienta con el mismo cuidado que el resto de la revista. Toda publicación
        patrocinada lleva la etiqueta «Patrocinado» y el nombre de quien la patrocina, a la vista.
      </p>
      <h2>Espacios publicitarios</h2>
      <p>
        Un anuncio con imagen, titular y enlace en la portada o al final de los artículos, siempre marcado como
        «Publicidad». Los enlaces patrocinados se señalan a los buscadores como tales.
      </p>
      {email ? (
        <>
          <h2>Hablemos</h2>
          <p>
            Escríbenos a <a href={`mailto:${email}?subject=Publicidad`}>{email}</a> y te contamos fechas y condiciones.
          </p>
        </>
      ) : null}
    </ProsePage>
  );
}
