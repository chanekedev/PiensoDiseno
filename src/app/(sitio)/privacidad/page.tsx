import type { Metadata } from "next";

import { ProsePage } from "@/components/site/prose-page";
import { contactEmail } from "@/lib/env";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos tratamos en Pienso Diseño y para qué.",
  alternates: { canonical: routes.privacy },
};

/*
 * DRAFT. Describes what the code actually does today. Before launch the owner
 * must add the legal identity of the data controller and have it reviewed for
 * the jurisdiction the site operates in.
 */
export default function PrivacyPage() {
  const email = contactEmail();
  return (
    <ProsePage title="Privacidad" lead="Leer Pienso Diseño no requiere cuenta ni deja rastro publicitario. Esto es lo poco que tratamos y por qué.">
      <h2>Si solo lees</h2>
      <p>
        No usamos cookies de publicidad ni de seguimiento. El servidor registra datos técnicos de cada visita, como la
        dirección IP, durante el tiempo necesario para mantener el sitio seguro y funcionando.
      </p>
      <h2>Si nos envías un proyecto</h2>
      <p>
        El formulario «Publica tu proyecto» guarda tu nombre, tu correo, los datos del proyecto y los archivos que
        subas. Los usamos solo para revisar el envío, escribirte sobre él y, si lo publicamos, dar los créditos que
        nos indicas. Los archivos se guardan en un almacenamiento privado al que solo accede el equipo editorial.
      </p>
      <p>
        Para frenar el envío masivo de spam, cada envío guarda además una huella cifrada de tu conexión. No es tu
        dirección IP ni permite recuperarla: solo sirve para contar cuántos envíos llegan desde una misma conexión.
      </p>
      <p>Si no publicamos el proyecto, borramos el envío y sus archivos cuando ya no los necesitamos para responderte.</p>
      <h2>Quién nos ayuda</h2>
      <p>
        Guardamos los datos en Supabase (base de datos y archivos) y servimos el sitio desde nuestro proveedor de
        alojamiento. Ninguno de los dos puede usarlos para fines propios.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Puedes pedirnos ver, corregir o borrar tus datos, o retirar tu envío, en cualquier momento
        {email ? (
          <>
            {" "}
            escribiendo a <a href={`mailto:${email}?subject=Privacidad`}>{email}</a>
          </>
        ) : null}
        .
      </p>
    </ProsePage>
  );
}
