import "server-only";

import type { PostPayload } from "../actions";
import type { BlockDoc } from "@/lib/content/types";
import { createStaffClient } from "@/lib/supabase/server";

/** The post as the studio edits it (RLS decides whether this person may see it). */
export async function loadPostForEditing(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createStaffClient();
  const { data: p } = await supabase
    .from("posts")
    .select(
      `id, title, slug, type, status, dek, body, cover_path, cover_alt, cover_width, cover_height, cover_blur,
       source_name, source_url, is_featured, featured_rank, sponsor_id, seo_title, seo_description, canonical_url,
       noindex, published_at, updated_at,
       author:profiles ( display_name, username ),
       post_tags ( tag_id ), post_software ( software_id ),
       post_credits ( name, credit_role, behance_url, portfolio_url, instagram_url, sort_order ),
       post_attachments ( id, file_name, description, size_bytes, storage_path, created_at )`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!p) return null;

  const payload: PostPayload = {
    id: p.id,
    title: p.title,
    slug: p.slug,
    type: p.type,
    status: p.status,
    dek: p.dek ?? "",
    body: p.body as unknown as BlockDoc,
    cover: p.cover_path
      ? { path: p.cover_path, alt: p.cover_alt ?? "", width: p.cover_width, height: p.cover_height, blur: p.cover_blur }
      : null,
    sourceName: p.source_name ?? "",
    sourceUrl: p.source_url ?? "",
    collectionIds: p.post_tags.map((t) => t.tag_id),
    softwareIds: p.post_software.map((s) => s.software_id),
    credits: [...p.post_credits]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        name: c.name,
        role: c.credit_role ?? "",
        behance: c.behance_url ?? "",
        portfolio: c.portfolio_url ?? "",
        instagram: c.instagram_url ?? "",
      })),
    isFeatured: p.is_featured,
    featuredRank: p.featured_rank,
    sponsorId: p.sponsor_id,
    seoTitle: p.seo_title ?? "",
    seoDescription: p.seo_description ?? "",
    canonicalUrl: p.canonical_url ?? "",
    noindex: p.noindex,
    publishedAt: p.published_at ?? "",
  };
  const attachments = [...p.post_attachments]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((a) => ({ id: a.id, fileName: a.file_name, description: a.description, sizeBytes: a.size_bytes, storagePath: a.storage_path }));
  return { payload, attachments, updatedAt: p.updated_at, author: p.author };
}
