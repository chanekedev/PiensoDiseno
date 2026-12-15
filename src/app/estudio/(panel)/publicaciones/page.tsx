import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Empty, StatusPill, StudioPage, postStatusLabel, timeAgo } from "@/components/studio/ui";
import { buttonClass } from "@/components/ui/button";
import { hasRole, requireRole } from "@/lib/auth/staff";
import { postTypeLabel } from "@/lib/content/format";
import { routes } from "@/lib/routes";
import { createStaffClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

import { createPost } from "./actions";

export const metadata: Metadata = { title: "Publicaciones" };

const FILTERS: { value: Enums<"post_status"> | "todas"; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "draft", label: "Borradores" },
  { value: "in_review", label: "En revisión" },
  { value: "published", label: "Publicadas" },
  { value: "archived", label: "Archivadas" },
];

const tab =
  "inline-flex min-h-10 items-center rounded-pill border border-rule px-4 text-sm no-underline transition-[background-color] duration-(--dur-short) " +
  "is-hover:bg-paper-2 is-active:bg-paper-3 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

async function List({ searchParams }: { searchParams: PageProps<"/estudio/publicaciones">["searchParams"] }) {
  const member = await requireRole("author");
  const sp = await searchParams;
  const estado = FILTERS.some((f) => f.value === sp.estado) ? (sp.estado as (typeof FILTERS)[number]["value"]) : "todas";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";

  const supabase = await createStaffClient();
  let query = supabase
    .from("posts")
    .select("id, title, slug, type, status, updated_at, published_at, author:profiles ( display_name, username )")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (estado !== "todas") query = query.eq("status", estado);
  if (q) query = query.ilike("title", `%${q.replace(/[%_]/g, "")}%`);
  // Authors see their own work here; published posts by others live on the site.
  if (!hasRole(member, "editor")) query = query.eq("author_id", member.id);
  const { data: posts } = await query;

  return (
    <StudioPage
      title="Publicaciones"
      actions={
        <form action={createPost}>
          <button type="submit" className={buttonClass("primary")}>
            Nueva publicación
          </button>
        </form>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f.value}
              href={f.value === "todas" ? routes.studio.posts : `${routes.studio.posts}?estado=${f.value}`}
              aria-current={estado === f.value ? "page" : undefined}
              className={tab}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <form role="search" className="flex items-center gap-2">
          {estado !== "todas" ? <input type="hidden" name="estado" value={estado} /> : null}
          <label htmlFor="buscar-titulo" className="visually-hidden">
            Buscar por título
          </label>
          <input
            id="buscar-titulo"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Buscar por título"
            className="min-h-10 w-56 border border-ink/35 px-3 text-sm is-hover:border-ink is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus"
          />
        </form>
      </div>

      {posts?.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-ink text-sm text-muted">
                <th scope="col" className="py-3 pr-4 font-normal">Título</th>
                <th scope="col" className="py-3 pr-4 font-normal">Tipo</th>
                <th scope="col" className="py-3 pr-4 font-normal">Estado</th>
                <th scope="col" className="py-3 pr-4 font-normal">Autoría</th>
                <th scope="col" className="py-3 font-normal">Editado</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id} className="border-b border-rule">
                  <td className="py-4 pr-4">
                    <Link href={routes.studio.post(p.id)} className="font-bold underline decoration-transparent is-hover:decoration-current is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus">
                      {p.title}
                    </Link>
                    <div className="text-sm text-muted">/{p.slug}</div>
                  </td>
                  <td className="py-4 pr-4 text-sm">{postTypeLabel[p.type]}</td>
                  <td className="py-4 pr-4">
                    <StatusPill attention={p.status === "in_review"}>{postStatusLabel[p.status]}</StatusPill>
                  </td>
                  <td className="py-4 pr-4 text-sm">{p.author?.display_name || p.author?.username}</td>
                  <td className="py-4 text-sm text-muted">{timeAgo(p.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{q ? "Ningún título coincide con esa búsqueda." : "No hay publicaciones en este estado."}</Empty>
      )}
    </StudioPage>
  );
}

export default function PostsPage(props: PageProps<"/estudio/publicaciones">) {
  return (
    <Suspense fallback={<div className="shell min-h-[60vh] py-10" aria-busy="true" />}>
      <List searchParams={props.searchParams} />
    </Suspense>
  );
}
