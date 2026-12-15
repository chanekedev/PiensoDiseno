"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { hasRole, requireRole } from "@/lib/auth/staff";
import { cacheTags } from "@/lib/cache-tags";
import { DRAFT_SLUG_PREFIX, slugify } from "@/lib/content/slug";
import type { BlockDoc } from "@/lib/content/types";
import { reservedSlugs } from "@/lib/routes";
import { createStaffClient } from "@/lib/supabase/server";
import { isHttpUrl } from "@/lib/submissions";
import type { Enums } from "@/types/database";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TYPES: Enums<"post_type">[] = ["project", "case_study", "roundup", "tutorial", "article", "interview"];
const STATUSES: Enums<"post_status">[] = ["draft", "in_review", "published", "archived"];

export type PostPayload = {
  id: string;
  title: string;
  slug: string;
  type: Enums<"post_type">;
  status: Enums<"post_status">;
  dek: string;
  body: BlockDoc;
  cover: { path: string; alt: string; width: number | null; height: number | null; blur: string | null } | null;
  sourceName: string;
  sourceUrl: string;
  collectionIds: number[];
  softwareIds: number[];
  credits: { name: string; role: string; behance: string; portfolio: string; instagram: string }[];
  isFeatured: boolean;
  featuredRank: number | null;
  sponsorId: string | null;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  noindex: boolean;
  /** ISO date to publish on; empty means now when publishing. */
  publishedAt: string;
};

export type SaveResult =
  | { ok: true; savedAt: string; status: Enums<"post_status">; slug: string }
  | { ok: false; errors: Partial<Record<keyof PostPayload | "form", string>> };

export async function createPost(): Promise<void> {
  const member = await requireRole("author");
  const supabase = await createStaffClient();
  const suffix = crypto.randomUUID().slice(0, 8);
  const { data, error } = await supabase
    .from("posts")
    .insert({ title: "Sin título", slug: `${DRAFT_SLUG_PREFIX}${suffix}`, author_id: member.id, status: "draft" })
    .select("id")
    .single();
  if (error || !data) throw new Error(`No se pudo crear la publicación: ${error?.message}`);
  redirect(`/estudio/publicaciones/${data.id}`);
}

function validate(p: PostPayload, isEditor: boolean) {
  const e: Partial<Record<keyof PostPayload | "form", string>> = {};
  const title = p.title.trim();
  if (!title) e.title = "Escribe un título.";
  else if (title.length > 200) e.title = "Usa 200 caracteres como máximo.";
  if (!SLUG.test(p.slug) || p.slug.length > 120) e.slug = "Solo minúsculas, números y guiones (ej.: identidad-cafe-norte).";
  else if ((reservedSlugs as readonly string[]).includes(p.slug)) e.slug = "Esa dirección ya la usa una sección del sitio.";
  if (!TYPES.includes(p.type)) e.type = "Elige un tipo.";
  if (!STATUSES.includes(p.status)) e.status = "Estado no válido.";
  else if (!isEditor && (p.status === "published" || p.status === "archived"))
    e.status = "Solo el equipo de edición publica. Envíala a revisión.";
  if (p.dek.length > 400) e.dek = "La entradilla admite 400 caracteres.";
  if (p.cover && !p.cover.alt.trim()) e.cover = "La portada necesita un texto alternativo.";
  if (p.sourceUrl.trim() && !isHttpUrl(p.sourceUrl.trim())) e.sourceUrl = "El enlace debe empezar por https://";
  if (p.sourceName.length > 120) e.sourceName = "Usa 120 caracteres como máximo.";
  if (p.seoTitle.length > 70) e.seoTitle = "El título SEO admite 70 caracteres.";
  if (p.seoDescription.length > 170) e.seoDescription = "La descripción SEO admite 170 caracteres.";
  if (p.canonicalUrl.trim() && !isHttpUrl(p.canonicalUrl.trim())) e.canonicalUrl = "El enlace canónico debe empezar por https://";
  if (p.credits.some((c) => !c.name.trim())) e.credits = "Cada crédito necesita un nombre.";
  else if (p.credits.some((c) => [c.behance, c.portfolio, c.instagram].some((u) => u.trim() && !isHttpUrl(u.trim()))))
    e.credits = "Los enlaces de los créditos deben empezar por https://";
  if (p.body?.type !== "doc") e.body = "El contenido no es válido.";
  if (p.publishedAt && Number.isNaN(Date.parse(p.publishedAt))) e.publishedAt = "Fecha no válida.";
  return e;
}

function dbError(error: { code?: string; message: string }): SaveResult {
  if (error.code === "23505") return { ok: false, errors: { slug: "Ya hay otra publicación con esa dirección." } };
  if (error.code === "42501") return { ok: false, errors: { form: "No tienes permiso para este cambio." } };
  if (error.message.includes("alt text")) {
    return { ok: false, errors: { body: "Todas las imágenes del contenido necesitan texto alternativo antes de publicar." } };
  }
  if (error.message.includes("posts_slug_not_reserved")) {
    return { ok: false, errors: { slug: "Esa dirección ya la usa una sección del sitio." } };
  }
  console.error("savePost", error);
  return { ok: false, errors: { form: "No se pudo guardar. Vuelve a intentarlo." } };
}

export async function savePost(p: PostPayload): Promise<SaveResult> {
  const member = await requireRole("author");
  const isEditor = hasRole(member, "editor");
  const payload: PostPayload = { ...p, slug: p.slug.trim() || slugify(p.title) };
  const errors = validate(payload, isEditor);
  if (Object.keys(errors).length) return { ok: false, errors };

  const supabase = await createStaffClient();
  const { data: before } = await supabase.from("posts").select("slug, status, author:profiles ( username )").eq("id", p.id).maybeSingle();
  if (!before) return { ok: false, errors: { form: "Esta publicación ya no existe o no puedes editarla." } };

  const update = {
    title: payload.title.trim(),
    slug: payload.slug,
    type: payload.type,
    status: payload.status,
    dek: payload.dek.trim() || null,
    body: payload.body as unknown as never,
    cover_path: payload.cover?.path ?? null,
    cover_alt: payload.cover?.alt.trim() || null,
    cover_width: payload.cover?.width ?? null,
    cover_height: payload.cover?.height ?? null,
    cover_blur: payload.cover?.blur ?? null,
    source_name: payload.sourceName.trim() || null,
    source_url: payload.sourceUrl.trim() || null,
    seo_title: payload.seoTitle.trim() || null,
    seo_description: payload.seoDescription.trim() || null,
    canonical_url: payload.canonicalUrl.trim() || null,
    noindex: payload.noindex,
    ...(payload.status === "published" && payload.publishedAt ? { published_at: new Date(payload.publishedAt).toISOString() } : {}),
    // Curation fields only travel when an editor saves; the DB refuses them from authors anyway.
    ...(isEditor
      ? {
          is_featured: payload.isFeatured,
          featured_rank: payload.isFeatured ? payload.featuredRank : null,
          sponsor_id: payload.sponsorId || null,
        }
      : {}),
  };

  const { data: saved, error } = await supabase
    .from("posts")
    .update(update)
    .eq("id", p.id)
    .select("slug, status, updated_at")
    .single();
  if (error || !saved) return dbError(error ?? { message: "sin fila" });

  // Collections: replace only collection tags, leave any other tags alone.
  const { data: allCollections } = await supabase.from("tags").select("id, slug").eq("is_collection", true);
  const collectionIds = new Set((allCollections ?? []).map((t) => t.id));
  const chosen = payload.collectionIds.filter((id) => collectionIds.has(id));
  const dropped = [...collectionIds].filter((id) => !chosen.includes(id));
  const ops = await Promise.all([
    dropped.length ? supabase.from("post_tags").delete().eq("post_id", p.id).in("tag_id", dropped) : null,
    chosen.length
      ? supabase.from("post_tags").upsert(chosen.map((tag_id) => ({ post_id: p.id, tag_id })), { onConflict: "post_id,tag_id" })
      : null,
    supabase.from("post_software").delete().eq("post_id", p.id),
    supabase.from("post_credits").delete().eq("post_id", p.id),
  ]);
  const later = await Promise.all([
    payload.softwareIds.length
      ? supabase.from("post_software").insert(payload.softwareIds.map((software_id) => ({ post_id: p.id, software_id })))
      : null,
    payload.credits.length
      ? supabase.from("post_credits").insert(
          payload.credits.map((c, i) => ({
            post_id: p.id,
            name: c.name.trim(),
            credit_role: c.role.trim() || null,
            behance_url: c.behance.trim() || null,
            portfolio_url: c.portfolio.trim() || null,
            instagram_url: c.instagram.trim() || null,
            sort_order: i,
          })),
        )
      : null,
  ]);
  const relError = [...ops, ...later].find((r) => r?.error)?.error;
  if (relError) return dbError(relError);

  // Expire what readers see: feeds, the post (old and new address), its collections and its author.
  updateTag(cacheTags.posts);
  updateTag(cacheTags.post(before.slug));
  updateTag(cacheTags.post(saved.slug));
  for (const t of allCollections ?? []) if (chosen.includes(t.id)) updateTag(cacheTags.tag(t.slug));
  if (before.author?.username) updateTag(cacheTags.author(before.author.username));

  return { ok: true, savedAt: saved.updated_at, status: saved.status, slug: saved.slug };
}

export async function deletePost(id: string): Promise<void> {
  await requireRole("author");
  const supabase = await createStaffClient();
  const { data: post } = await supabase.from("posts").select("slug").eq("id", id).maybeSingle();
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw new Error("No se pudo borrar: solo se borran borradores propios, o cualquiera si editas.");
  // Files in Storage under posts/{id}/ are left for a cleanup job; they are unlisted.
  updateTag(cacheTags.posts);
  if (post) updateTag(cacheTags.post(post.slug));
  redirect("/estudio/publicaciones");
}
