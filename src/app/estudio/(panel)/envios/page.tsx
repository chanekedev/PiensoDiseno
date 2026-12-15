import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Empty, StatusPill, StudioPage, submissionStatusLabel, timeAgo } from "@/components/studio/ui";
import { requireRole } from "@/lib/auth/staff";
import { routes } from "@/lib/routes";
import { createStaffClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

export const metadata: Metadata = { title: "Envíos" };

const FILTERS: { value: Enums<"submission_status"> | "todos"; label: string }[] = [
  { value: "new", label: "Nuevos" },
  { value: "in_review", label: "En revisión" },
  { value: "accepted", label: "Aceptados" },
  { value: "declined", label: "Descartados" },
  { value: "todos", label: "Todos" },
];

const tab =
  "inline-flex min-h-10 items-center rounded-pill border border-rule px-4 text-sm no-underline transition-[background-color] duration-(--dur-short) " +
  "is-hover:bg-paper-2 is-active:bg-paper-3 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

async function Inbox({ searchParams }: { searchParams: PageProps<"/estudio/envios">["searchParams"] }) {
  await requireRole("editor");
  const sp = await searchParams;
  const estado = FILTERS.some((f) => f.value === sp.estado) ? (sp.estado as (typeof FILTERS)[number]["value"]) : "new";
  const supabase = await createStaffClient();
  let query = supabase
    .from("submissions")
    .select("id, title, contact_name, studio_name, status, created_at, submission_media ( count )")
    .order("created_at", { ascending: estado === "new" })
    .limit(100);
  if (estado !== "todos") query = query.eq("status", estado);
  const { data } = await query;

  return (
    <StudioPage title="Envíos">
      <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f.value} href={`${routes.studio.submissions}?estado=${f.value}`} aria-current={estado === f.value ? "page" : undefined} className={tab}>
            {f.label}
          </Link>
        ))}
      </nav>
      {data?.length ? (
        <ul role="list" className="m-0 list-none divide-y divide-rule border-y border-rule p-0">
          {data.map((s) => (
            <li key={s.id}>
              <Link
                href={routes.studio.submission(s.id)}
                className="grid gap-1 py-4 no-underline min-[60rem]:grid-cols-[minmax(0,1fr)_14rem_8rem_8rem] min-[60rem]:items-center min-[60rem]:gap-4 is-hover:[&_.t]:underline is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus"
              >
                <span className="t font-bold">{s.title}</span>
                <span className="text-sm text-ink-2">{[s.contact_name, s.studio_name].filter(Boolean).join(", ")}</span>
                <StatusPill attention={s.status === "new"}>{submissionStatusLabel[s.status]}</StatusPill>
                <span className="text-sm text-muted min-[60rem]:text-right">{timeAgo(s.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No hay envíos en este estado.</Empty>
      )}
    </StudioPage>
  );
}

export default function SubmissionsPage(props: PageProps<"/estudio/envios">) {
  return (
    <Suspense fallback={<div className="shell min-h-[60vh] py-10" aria-busy="true" />}>
      <Inbox searchParams={props.searchParams} />
    </Suspense>
  );
}
