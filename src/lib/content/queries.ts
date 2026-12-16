import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import { seedCollections } from "@/lib/content/seed";
import { isSupabaseConfigured } from "@/lib/env";
import { publicUrl } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";
import type { Enums } from "@/types/database";

import type {
  Attachment,
  AuthorRef,
  BlockDoc,
  CollectionRef,
  CreditLine,
  ImageAsset,
  Page,
  PostDetail,
  PostSummary,
  SocialLink,
  SoftwareRef,
} from "./types";

/*
 * Public reads. Every function is `'use cache'` with the cookie-free client, so
 * results are prerendered and shared by all visitors; RLS shows only published
 * posts whose date has passed. The studio expires them by tag after each write.
 * Without Supabase variables they return empty results (fresh checkout, CI).
 */

export const PER_PAGE = 24;

const SUMMARY = `
  id, slug, title, type, dek, published_at, is_featured, sponsor_id, source_name,
  cover_path, cover_alt, cover_width, cover_height, cover_blur,
  post_tags ( tags ( slug, name, is_collection, sort_order ) ),
  post_credits ( name, sort_order )
` as const;

type SummaryRow = {
  id: string;
  slug: string;
  title: string;
  type: Enums<"post_type">;
  dek: string | null;
  published_at: string | null;
  is_featured: boolean;
  sponsor_id: string | null;
  source_name: string | null;
  cover_path: string | null;
  cover_alt: string | null;
  cover_width: number | null;
  cover_height: number | null;
  cover_blur: string | null;
  post_tags: { tags: { slug: string; name: string; is_collection: boolean; sort_order: number } | null }[];
  post_credits: { name: string; sort_order: number }[];
};

function coverOf(row: Pick<SummaryRow, "cover_path" | "cover_alt" | "cover_width" | "cover_height" | "cover_blur">): ImageAsset | null {
  if (!row.cover_path) return null;
  return {
    src: publicUrl("editorial", row.cover_path),
    alt: row.cover_alt ?? "",
    // Older rows without a measured size fall back to 3:2.
    width: row.cover_width ?? 1500,
    height: row.cover_height ?? 1000,
    blurDataURL: row.cover_blur,
  };
}

function collectionsOf(row: Pick<SummaryRow, "post_tags">): CollectionRef[] {
  return row.post_tags
    .map((pt) => pt.tags)
    .filter((t): t is NonNullable<typeof t> => Boolean(t?.is_collection))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(({ slug, name }) => ({ slug, name }));
}

function toSummary(row: SummaryRow): PostSummary {
  const firstCredit = [...row.post_credits].sort((a, b) => a.sort_order - b.sort_order)[0]?.name;
  return {
    slug: row.slug,
    title: row.title,
    type: row.type,
    dek: row.dek,
    cover: coverOf(row),
    publishedAt: row.published_at ?? new Date(0).toISOString(),
    collections: collectionsOf(row),
    credit: firstCredit ?? row.source_name,
    sponsored: Boolean(row.sponsor_id),
    featured: row.is_featured,
  };
}

function pageOf<T>(items: T[], total: number, page: number, perPage = PER_PAGE): Page<T> {
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / perPage)) };
}

const emptyPage = <T,>(page: number): Page<T> => ({ items: [], total: 0, page, pageCount: 1 });

/** PostgREST answers 416 when a page starts past the last row: that page is simply empty. */
function pastEnd(status: number, error: { code?: string } | null): boolean {
  return status === 416 || error?.code === "PGRST103";
}

function fail(where: string, error: { message: string }): never {
  throw new Error(`Supabase (${where}): ${error.message}`);
}

function socialLinks(r: { behance_url?: string | null; portfolio_url?: string | null; website_url?: string | null; instagram_url?: string | null }): SocialLink[] {
  const links: SocialLink[] = [];
  if (r.behance_url) links.push({ label: "Behance", href: r.behance_url });
  if (r.portfolio_url) links.push({ label: "Portafolio", href: r.portfolio_url });
  if (r.website_url) links.push({ label: "Web", href: r.website_url });
  if (r.instagram_url) links.push({ label: "Instagram", href: r.instagram_url });
  return links;
}

/* -------------------------------------------------------------- Taxonomy */

export async function getCollections(): Promise<(CollectionRef & { description: string | null })[]> {
  "use cache";
  cacheTag(cacheTags.taxonomy);
  cacheLife("days");
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("tags")
    .select("slug, name, description")
    .eq("is_collection", true)
    .order("sort_order");
  if (error) fail("getCollections", error);
  return data;
}

export async function getSoftware(): Promise<SoftwareRef[]> {
  "use cache";
  cacheTag(cacheTags.taxonomy);
  cacheLife("days");
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient().from("software").select("slug, name").order("sort_order");
  if (error) fail("getSoftware", error);
  return data;
}

/* -------------------------------------------------------------- Feeds */

/** Editors' picks for the top of the home page, by rank then date. */
export async function getFeatured(limit = 4): Promise<PostSummary[]> {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(SUMMARY)
    .eq("is_featured", true)
    .order("featured_rank", { ascending: true, nullsFirst: false })
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) fail("getFeatured", error);
  return (data as SummaryRow[]).map(toSummary);
}

/** Newest first. `exclude` keeps the featured posts out of page 1. */
export async function getLatest(page = 1, exclude: string[] = []): Promise<Page<PostSummary>> {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return emptyPage(page);
  const from = (page - 1) * PER_PAGE;
  let query = createPublicClient()
    .from("posts")
    .select(SUMMARY, { count: "exact" })
    .order("published_at", { ascending: false })
    .range(from, from + PER_PAGE - 1);
  if (exclude.length) query = query.not("slug", "in", `(${exclude.join(",")})`);
  const { data, error, count, status } = await query;
  if (pastEnd(status, error)) return emptyPage(page);
  if (error) fail("getLatest", error);
  return pageOf((data as SummaryRow[]).map(toSummary), count ?? 0, page);
}

export async function getCollection(slug: string): Promise<(CollectionRef & { description: string | null }) | null> {
  "use cache";
  cacheTag(cacheTags.taxonomy, cacheTags.tag(slug));
  cacheLife("days");
  // Without Supabase (a fresh checkout), the starter collections still open as empty pages.
  if (!isSupabaseConfigured()) {
    const seed = seedCollections.find((c) => c.slug === slug);
    return seed ? { ...seed, description: null } : null;
  }
  const { data, error } = await createPublicClient()
    .from("tags")
    .select("slug, name, description")
    .eq("slug", slug)
    .maybeSingle();
  if (error) fail("getCollection", error);
  return data;
}

export async function getCollectionFeed(slug: string, page = 1): Promise<Page<PostSummary>> {
  "use cache";
  cacheTag(cacheTags.posts, cacheTags.tag(slug));
  cacheLife("hours");
  if (!isSupabaseConfigured()) return emptyPage(page);
  const from = (page - 1) * PER_PAGE;
  const { data, error, count, status } = await createPublicClient()
    .from("posts")
    .select(`${SUMMARY}, filter:post_tags!inner ( tags!inner ( slug ) )`, { count: "exact" })
    .eq("filter.tags.slug", slug)
    .order("published_at", { ascending: false })
    .range(from, from + PER_PAGE - 1);
  if (pastEnd(status, error)) return emptyPage(page);
  if (error) fail("getCollectionFeed", error);
  return pageOf((data as unknown as SummaryRow[]).map(toSummary), count ?? 0, page);
}

/** One recent cover per collection, for the collections index. */
export async function getCollectionCovers(): Promise<Record<string, ImageAsset>> {
  "use cache";
  cacheTag(cacheTags.posts, cacheTags.taxonomy);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return {};
  const { data, error } = await createPublicClient()
    .from("posts")
    .select("cover_path, cover_alt, cover_width, cover_height, cover_blur, post_tags ( tags ( slug, is_collection ) )")
    .not("cover_path", "is", null)
    .order("published_at", { ascending: false })
    .limit(200);
  if (error) fail("getCollectionCovers", error);
  const covers: Record<string, ImageAsset> = {};
  for (const row of data) {
    const cover = coverOf(row);
    if (!cover) continue;
    for (const pt of row.post_tags) {
      if (pt.tags?.is_collection && !covers[pt.tags.slug]) covers[pt.tags.slug] = cover;
    }
  }
  return covers;
}

/* -------------------------------------------------------------- Search */

export type SearchParams = {
  q?: string;
  programa?: string;
  tipo?: Enums<"post_type">;
  coleccion?: string;
  page?: number;
};

export async function searchPosts({ q, programa, tipo, coleccion, page = 1 }: SearchParams): Promise<Page<PostSummary>> {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife("minutes");
  if (!isSupabaseConfigured()) return emptyPage(page);
  const supabase = createPublicClient();
  // Ask for one more than a page to know whether another page exists.
  const { data: hits, error } = await supabase.rpc("search_posts", {
    q: q || undefined,
    p_software: programa ? [programa] : undefined,
    p_type: tipo,
    p_tag: coleccion || undefined,
    p_limit: PER_PAGE + 1,
    p_offset: (page - 1) * PER_PAGE,
  });
  if (error) fail("searchPosts", error);
  const more = hits.length > PER_PAGE;
  const ids = hits.slice(0, PER_PAGE).map((h) => h.id);
  if (!ids.length) return emptyPage(page);

  const { data, error: e2 } = await supabase.from("posts").select(SUMMARY).in("id", ids);
  if (e2) fail("searchPosts/hydrate", e2);
  const byId = new Map((data as SummaryRow[]).map((r) => [r.id, r]));
  const items = ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [toSummary(row)] : [];
  });
  const seen = (page - 1) * PER_PAGE + items.length;
  return { items, total: more ? seen + 1 : seen, page, pageCount: more ? page + 1 : page };
}

/* -------------------------------------------------------------- Posts */

export async function getPost(slug: string): Promise<PostDetail | null> {
  "use cache";
  cacheTag(cacheTags.posts, cacheTags.post(slug));
  cacheLife("hours");
  if (!isSupabaseConfigured()) return null;
  const { data: row, error } = await createPublicClient()
    .from("posts")
    .select(
      `${SUMMARY}, body, reading_minutes, updated_at, source_url,
       seo_title, seo_description, og_image_path, canonical_url, noindex,
       author:profiles ( username, display_name, bio, avatar_path, behance_url, instagram_url, website_url ),
       credits:post_credits ( name, credit_role, behance_url, portfolio_url, instagram_url, sort_order ),
       post_software ( software ( slug, name, sort_order ) ),
       post_attachments ( id, file_name, description, size_bytes, created_at ),
       sponsor:sponsors ( name, url )`,
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) fail("getPost", error);
  if (!row) return null;

  const summary = toSummary(row as unknown as SummaryRow);
  const author: AuthorRef | null = row.author
    ? {
        username: row.author.username,
        displayName: row.author.display_name || row.author.username,
        bio: row.author.bio,
        avatar: row.author.avatar_path
          ? { src: publicUrl("avatars", row.author.avatar_path), width: 256, height: 256, alt: "" }
          : null,
        links: socialLinks(row.author),
      }
    : null;
  const credits: CreditLine[] = [...row.credits]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((c) => ({ name: c.name, role: c.credit_role, links: socialLinks(c) }));
  const software: SoftwareRef[] = row.post_software
    .map((ps) => ps.software)
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(({ slug: s, name }) => ({ slug: s, name }));
  const attachments: Attachment[] = [...row.post_attachments]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((a) => ({ id: a.id, fileName: a.file_name, description: a.description, sizeBytes: a.size_bytes }));

  return {
    ...summary,
    id: row.id,
    body: row.body as unknown as BlockDoc,
    readingMinutes: row.reading_minutes,
    updatedAt: row.updated_at,
    author,
    credits,
    software,
    attachments,
    source: row.source_url ? { name: row.source_name, url: row.source_url } : null,
    sponsor: row.sponsor ? { name: row.sponsor.name, url: row.sponsor.url } : null,
    seo: {
      title: row.seo_title,
      description: row.seo_description,
      image: row.og_image_path
        ? { src: publicUrl("editorial", row.og_image_path), width: 1200, height: 630, alt: row.title }
        : summary.cover,
      canonical: row.canonical_url,
      noindex: row.noindex,
    },
  };
}

/** Posts sharing the first collection, newest first, without the current one. */
export async function getRelated(slug: string, collection: string | undefined, limit = 4): Promise<PostSummary[]> {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return [];
  const supabase = createPublicClient();
  const { data, error } = collection
    ? await supabase
        .from("posts")
        .select(`${SUMMARY}, filter:post_tags!inner ( tags!inner ( slug ) )`)
        .eq("filter.tags.slug", collection)
        .neq("slug", slug)
        .order("published_at", { ascending: false })
        .limit(limit)
    : await supabase.from("posts").select(SUMMARY).neq("slug", slug).order("published_at", { ascending: false }).limit(limit);
  if (error) fail("getRelated", error);
  return (data as unknown as SummaryRow[]).map(toSummary);
}

/** A few slugs to prerender at build time; at least one value, as Cache Components requires. */
export async function getRecentSlugs(limit = 20): Promise<string[]> {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("posts")
    .select("slug")
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) fail("getRecentSlugs", error);
  return data.map((r) => r.slug);
}

/* -------------------------------------------------------------- Authors */

export async function getAuthor(username: string): Promise<AuthorRef | null> {
  "use cache";
  cacheTag(cacheTags.author(username));
  cacheLife("days");
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await createPublicClient()
    .from("profiles")
    .select("username, display_name, bio, avatar_path, behance_url, instagram_url, website_url, role")
    .eq("username", username)
    .not("role", "is", null)
    .maybeSingle();
  if (error) fail("getAuthor", error);
  if (!data) return null;
  return {
    username: data.username,
    displayName: data.display_name || data.username,
    bio: data.bio,
    avatar: data.avatar_path ? { src: publicUrl("avatars", data.avatar_path), width: 256, height: 256, alt: "" } : null,
    links: socialLinks(data),
  };
}

export async function getAuthorFeed(username: string, page = 1): Promise<Page<PostSummary>> {
  "use cache";
  cacheTag(cacheTags.posts, cacheTags.author(username));
  cacheLife("hours");
  if (!isSupabaseConfigured()) return emptyPage(page);
  const from = (page - 1) * PER_PAGE;
  const { data, error, count, status } = await createPublicClient()
    .from("posts")
    .select(`${SUMMARY}, author:profiles!inner ( username )`, { count: "exact" })
    .eq("author.username", username)
    .order("published_at", { ascending: false })
    .range(from, from + PER_PAGE - 1);
  if (pastEnd(status, error)) return emptyPage(page);
  if (error) fail("getAuthorFeed", error);
  return pageOf((data as unknown as SummaryRow[]).map(toSummary), count ?? 0, page);
}

/* -------------------------------------------------------------- Feeds for machines */

export async function getFeedItems(limit = 30) {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(SUMMARY)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) fail("getFeedItems", error);
  return (data as SummaryRow[]).map(toSummary);
}

export async function getSitemapEntries(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheTag(cacheTags.posts);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("posts")
    .select("slug, updated_at")
    .eq("noindex", false)
    .order("published_at", { ascending: false })
    .limit(5000);
  if (error) fail("getSitemapEntries", error);
  return data.map((r) => ({ slug: r.slug, updatedAt: r.updated_at }));
}

/* -------------------------------------------------------------- Ads */

export type AdPlacement = {
  sponsor: string;
  href: string;
  headline: string | null;
  body: string | null;
  image: ImageAsset;
};

/** The live placement for a slot, if any. RLS only returns ads inside their window. */
export async function getAd(slot: Enums<"ad_slot">): Promise<AdPlacement | null> {
  "use cache";
  cacheTag(cacheTags.ads);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await createPublicClient()
    .from("ad_placements")
    .select("headline, body, target_url, image_path, image_alt, sponsors ( name )")
    .eq("slot", slot)
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail("getAd", error);
  if (!data) return null;
  return {
    sponsor: data.sponsors?.name ?? "",
    href: data.target_url,
    headline: data.headline,
    body: data.body,
    image: { src: publicUrl("sponsors", data.image_path), width: 1200, height: 800, alt: data.image_alt },
  };
}
