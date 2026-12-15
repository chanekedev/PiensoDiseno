import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { StatusPill, StudioPage, submissionStatusLabel, timeAgo } from "@/components/studio/ui";
import { buttonClass } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/staff";
import { routes } from "@/lib/routes";
import { createSubmissionPreviewUrl } from "@/lib/storage.server";
import { createStaffClient } from "@/lib/supabase/server";

import { createDraftFromSubmission, deleteSubmission, saveSubmissionNotes, setSubmissionStatus } from "../actions";

export const metadata: Metadata = { title: "Envío" };

async function Detail({ params }: { params: PageProps<"/estudio/envios/[id]">["params"] }) {
  await requireRole("editor");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createStaffClient();
  const { data: s } = await supabase
    .from("submissions")
    .select("*, submission_media ( id, storage_path, alt_text, sort_order )")
    .eq("id", id)
    .maybeSingle();
  if (!s) notFound();

  const [tagsRes, softwareRes, media] = await Promise.all([
    s.tag_ids.length ? supabase.from("tags").select("name").in("id", s.tag_ids) : Promise.resolve({ data: [] as { name: string }[] }),
    s.software_ids.length ? supabase.from("software").select("name").in("id", s.software_ids) : Promise.resolve({ data: [] as { name: string }[] }),
    Promise.all(
      [...s.submission_media]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(async (m) => ({ ...m, url: await createSubmissionPreviewUrl(m.storage_path).catch(() => null) })),
    ),
  ]);
  const credits = Array.isArray(s.credits) ? (s.credits as { name?: string; role?: string; url?: string }[]) : [];

  return (
    <StudioPage
      title={s.title}
      actions={
        <div className="flex flex-wrap gap-2">
          {s.published_post_id ? (
            <Link href={routes.studio.post(s.published_post_id)} className={buttonClass("primary", "sm")}>
              Abrir el borrador
            </Link>
          ) : (
            <form action={createDraftFromSubmission.bind(null, s.id)}>
              <button type="submit" className={buttonClass("primary", "sm")}>
                Crear borrador con este envío
              </button>
            </form>
          )}
          {s.status === "new" ? (
            <form action={setSubmissionStatus.bind(null, s.id, "in_review")}>
              <button type="submit" className={buttonClass("quiet", "sm")}>
                Marcar en revisión
              </button>
            </form>
          ) : null}
          {s.status !== "declined" && !s.published_post_id ? (
            <form action={setSubmissionStatus.bind(null, s.id, "declined")}>
              <button type="submit" className={buttonClass("quiet", "sm")}>
                Descartar
              </button>
            </form>
          ) : null}
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-3 text-sm text-ink-2">
        <StatusPill attention={s.status === "new"}>{submissionStatusLabel[s.status]}</StatusPill>
        <span>Recibido {timeAgo(s.created_at)}</span>
      </div>

      <div className="grid gap-12 min-[75rem]:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid content-start gap-10">
          <section aria-labelledby="resumen" className="grid gap-3">
            <h2 id="resumen" className="text-xl">
              Lo que nos cuentan
            </h2>
            <div className="grid max-w-[65ch] gap-4 text-lg leading-relaxed">
              {s.summary.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </section>
          <section aria-labelledby="archivos" className="grid gap-4">
            <h2 id="archivos" className="text-xl">
              Archivos ({media.length})
            </h2>
            {media.length ? (
              <ul role="list" className="m-0 grid list-none gap-6 p-0 min-[60rem]:grid-cols-2">
                {media.map((m) => (
                  <li key={m.id} className="grid gap-2">
                    {m.url && /\.(jpe?g|png|webp|avif|gif)$/i.test(m.storage_path) ? (
                      // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from a private bucket
                      <img src={m.url} alt={m.alt_text} className="h-auto w-full bg-paper-2" loading="lazy" />
                    ) : m.url ? (
                      <a href={m.url} className="underline">
                        Abrir archivo ({m.storage_path.split(".").pop()?.toUpperCase()})
                      </a>
                    ) : (
                      <p className="text-sm text-error">No se pudo cargar este archivo.</p>
                    )}
                    <p className="text-sm text-ink-2">{m.alt_text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-2">Este envío no llegó con archivos.</p>
            )}
          </section>
        </div>

        <aside aria-label="Datos del envío" className="grid content-start gap-8">
          <dl className="m-0 grid gap-4">
            <div>
              <dt className="text-sm text-muted">Contacto</dt>
              <dd className="m-0">
                {s.contact_name}
                <br />
                <a href={`mailto:${s.contact_email}`} className="underline">
                  {s.contact_email}
                </a>
              </dd>
            </div>
            {s.studio_name ? (
              <div>
                <dt className="text-sm text-muted">Estudio</dt>
                <dd className="m-0">{s.studio_name}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-sm text-muted">Proyecto completo</dt>
              <dd className="m-0 break-all">
                <a href={s.project_url} rel="noopener noreferrer" target="_blank" className="underline">
                  {s.project_url}
                </a>
              </dd>
            </div>
            {tagsRes.data?.length ? (
              <div>
                <dt className="text-sm text-muted">Colecciones</dt>
                <dd className="m-0">{tagsRes.data.map((t) => t.name).join(", ")}</dd>
              </div>
            ) : null}
            {softwareRes.data?.length ? (
              <div>
                <dt className="text-sm text-muted">Programas</dt>
                <dd className="m-0">{softwareRes.data.map((t) => t.name).join(", ")}</dd>
              </div>
            ) : null}
            {credits.length ? (
              <div>
                <dt className="text-sm text-muted">Créditos</dt>
                <dd className="m-0 grid gap-1">
                  {credits.map((c, i) => (
                    <span key={i}>
                      <strong>{c.name}</strong>
                      {c.role ? `, ${c.role}` : ""}
                      {c.url ? (
                        <>
                          {" "}
                          <a href={c.url} rel="noopener noreferrer" target="_blank" className="text-sm underline">
                            enlace
                          </a>
                        </>
                      ) : null}
                    </span>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>

          <form action={saveSubmissionNotes.bind(null, s.id)} className="grid gap-2">
            <label htmlFor="notes" className="text-sm font-bold">
              Notas internas
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={5}
              defaultValue={s.editor_notes ?? ""}
              className="w-full border border-ink/35 p-3 text-sm is-hover:border-ink is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus"
            />
            <button type="submit" className={`${buttonClass("quiet", "sm")} justify-self-start`}>
              Guardar notas
            </button>
          </form>

          <form action={deleteSubmission.bind(null, s.id)} className="grid gap-2 border-t border-rule pt-6">
            <p className="text-sm text-muted">Borra el envío y sus archivos. Úsalo con lo descartado o si quien lo envió lo pide.</p>
            <button type="submit" className={`${buttonClass("quiet", "sm")} justify-self-start border-error text-error`}>
              Borrar envío
            </button>
          </form>
        </aside>
      </div>
    </StudioPage>
  );
}

export default function SubmissionPage(props: PageProps<"/estudio/envios/[id]">) {
  return (
    <Suspense fallback={<div className="shell min-h-[60vh] py-10" aria-busy="true" />}>
      <Detail params={props.params} />
    </Suspense>
  );
}
