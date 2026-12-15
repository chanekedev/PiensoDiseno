import type { Metadata } from "next";

import { getCollections, getSoftware } from "@/lib/content/queries";
import { seedCollections, seedSoftware } from "@/lib/content/seed";
import { routes } from "@/lib/routes";

import { SubmissionForm } from "./submission-form";

export const metadata: Metadata = {
  title: "Publica tu proyecto",
  description: "Envíanos tu proyecto de diseño con imágenes y créditos. El equipo editorial lo revisa.",
  alternates: { canonical: routes.submit },
};

export default async function SubmitPage() {
  const [collections, software] = await Promise.all([getCollections(), getSoftware()]);
  return (
    <main id="contenido" className="shell pb-8">
      <div className="mx-auto grid max-w-[64rem] gap-12 pt-12 min-[60rem]:pt-16">
        <header className="grid gap-5">
          <h1 className="text-display-s">Publica tu proyecto</h1>
          <p className="lead text-ink-2">
            Branding, tipografía, ilustración, 3D, trabajo con IA: si lo hiciste tú y te gustaría verlo aquí,
            cuéntanoslo. El equipo editorial lee cada envío.
          </p>
          <ul className="grid list-disc gap-1 pl-6 text-ink-2 marker:text-muted">
            <li>Envía imágenes a buena resolución y un enlace donde ver el proyecto completo.</li>
            <li>Incluye los créditos de todas las personas que participaron.</li>
            <li>Si lo publicamos, te avisamos por correo.</li>
          </ul>
        </header>
        <SubmissionForm
          collections={collections.length ? collections.map(({ slug, name }) => ({ slug, name })) : seedCollections}
          software={software.length ? software : seedSoftware}
        />
      </div>
    </main>
  );
}
