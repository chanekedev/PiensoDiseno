import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Empty, StatusPill, StudioPage, postStatusLabel, timeAgo } from "@/components/studio/ui";
import { buttonClass } from "@/components/ui/button";
import { hasRole, requireRole } from "@/lib/auth/staff";
import { routes } from "@/lib/routes";
import { createStaffClient } from "@/lib/supabase/server";

import { createPost } from "./publicaciones/actions";

export const metadata: Metadata = { title: "Inicio" };

const rowLink =
  "grid gap-1 py-4 no-underline min-[40rem]:grid-cols-[minmax(0,1fr)_auto_8rem] min-[40rem]:items-center min-[40rem]:gap-4 " +
  "is-hover:[&_.t]:underline is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

async function Dashboard({ searchParams }: { searchParams: PageProps<"/estudio">["searchParams"] }) {
  const member = await requireRole("author");
  const sp = await searchParams;
  const isEditor = hasRole(member, "editor");
  const supabase = await createStaffClient();

  const mine = supabase
    .from("posts")
    .select("id, title, status, updated_at")
    .eq("author_id", member.id)
    .in("status", ["draft", "in_review"])
    .order("updated_at", { ascending: false })
    .limit(8);
  const review = isEditor
    ? supabase
        .from("posts")
        .select("id, title, status, updated_at, author:profiles ( display_name, username )")
        .eq("status", "in_review")
        .order("updated_at", { ascending: true })
        .limit(10)
    : null;
  const inbox = isEditor
    ? supabase
        .from("submissions")
        .select("id, title, contact_name, created_at", { count: "exact" })
        .eq("status", "new")
        .order("created_at", { ascending: true })
        .limit(8)
    : null;

  const [{ data: drafts }, reviewRes, inboxRes] = await Promise.all([mine, review, inbox]);

  return (
    <StudioPage
      title={`Hola, ${member.displayName}`}
      actions={
        <form action={createPost}>
          <button type="submit" className={buttonClass("primary")}>
            Nueva publicación
          </button>
        </form>
      }
    >
      {sp.aviso === "sin-permiso" ? (
        <p role="alert" className="border-l-2 border-error pl-4">
          Esa sección es para editores. Si crees que deberías verla, habla con una persona administradora.
        </p>
      ) : null}

      <div className="grid gap-12 min-[75rem]:grid-cols-[repeat(2,minmax(0,1fr))]">
        <section aria-labelledby="mis-borradores" className="grid content-start gap-4">
          <h2 id="mis-borradores" className="text-xl">
            Tus borradores
          </h2>
          {drafts?.length ? (
            <ul role="list" className="m-0 list-none divide-y divide-rule border-y border-rule p-0">
              {drafts.map((p) => (
                <li key={p.id}>
                  <Link href={routes.studio.post(p.id)} className={rowLink}>
                    <span className="t font-bold">{p.title}</span>
                    <StatusPill attention={p.status === "in_review"}>{postStatusLabel[p.status]}</StatusPill>
                    <span className="text-sm text-muted min-[40rem]:text-right">{timeAgo(p.updated_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No tienes borradores abiertos.</Empty>
          )}
        </section>

        {isEditor ? (
          <section aria-labelledby="por-revisar" className="grid content-start gap-4">
            <h2 id="por-revisar" className="text-xl">
              Esperan revisión
            </h2>
            {reviewRes?.data?.length ? (
              <ul role="list" className="m-0 list-none divide-y divide-rule border-y border-rule p-0">
                {reviewRes.data.map((p) => (
                  <li key={p.id}>
                    <Link href={routes.studio.post(p.id)} className={rowLink}>
                      <span className="t font-bold">{p.title}</span>
                      <span className="text-sm text-ink-2">{p.author?.display_name || p.author?.username}</span>
                      <span className="text-sm text-muted min-[40rem]:text-right">{timeAgo(p.updated_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nada pendiente de revisión.</Empty>
            )}
          </section>
        ) : null}

        {isEditor ? (
          <section aria-labelledby="envios-nuevos" className="grid content-start gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="envios-nuevos" className="text-xl">
                Envíos nuevos{inboxRes?.count ? ` (${inboxRes.count})` : ""}
              </h2>
              <Link href={routes.studio.submissions} className="underline is-hover:no-underline">
                Ver todos los envíos
              </Link>
            </div>
            {inboxRes?.data?.length ? (
              <ul role="list" className="m-0 list-none divide-y divide-rule border-y border-rule p-0">
                {inboxRes.data.map((s) => (
                  <li key={s.id}>
                    <Link href={routes.studio.submission(s.id)} className={rowLink}>
                      <span className="t font-bold">{s.title}</span>
                      <span className="text-sm text-ink-2">{s.contact_name}</span>
                      <span className="text-sm text-muted min-[40rem]:text-right">{timeAgo(s.created_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No hay envíos sin leer.</Empty>
            )}
          </section>
        ) : null}
      </div>
    </StudioPage>
  );
}

export default function StudioHome(props: PageProps<"/estudio">) {
  return (
    <Suspense fallback={<div className="shell min-h-[60vh] py-10" aria-busy="true" />}>
      <Dashboard searchParams={props.searchParams} />
    </Suspense>
  );
}
