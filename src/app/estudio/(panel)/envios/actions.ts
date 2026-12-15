"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/auth/staff";
import { slugify } from "@/lib/content/slug";
import type { BlockNode } from "@/lib/content/types";
import { buckets } from "@/lib/storage";
import { createStaffClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

const UUID = /^[0-9a-f-]{36}$/i;

export async function setSubmissionStatus(id: string, status: Enums<"submission_status">): Promise<void> {
  await requireRole("editor");
  if (!UUID.test(id)) return;
  const supabase = await createStaffClient();
  await supabase.from("submissions").update({ status }).eq("id", id);
  revalidatePath(`/estudio/envios/${id}`);
}

export async function saveSubmissionNotes(id: string, formData: FormData): Promise<void> {
  await requireRole("editor");
  if (!UUID.test(id)) return;
  const notes = String(formData.get("notes") ?? "").slice(0, 4000);
  const supabase = await createStaffClient();
  await supabase.from("submissions").update({ editor_notes: notes || null }).eq("id", id);
  revalidatePath(`/estudio/envios/${id}`);
}

/** Removes the submission and its files: for declined work, or when the sender asks. */
export async function deleteSubmission(id: string): Promise<void> {
  await requireRole("editor");
  if (!UUID.test(id)) return;
  const supabase = await createStaffClient();
  const { data: media } = await supabase.from("submission_media").select("storage_path").eq("submission_id", id);
  if (media?.length) await supabase.storage.from(buckets.submissions).remove(media.map((m) => m.storage_path));
  await supabase.from("submissions").delete().eq("id", id);
  redirect("/estudio/envios");
}

function sourceNameOf(url: string): string | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.endsWith("behance.net")) return "Behance";
    if (host.endsWith("dribbble.com")) return "Dribbble";
    if (host.endsWith("instagram.com")) return "Instagram";
    return host;
  } catch {
    return null;
  }
}

/**
 * Turns an accepted submission into a draft post: text, credits, collections,
 * tools and images (copied from the private bucket into the post's folder).
 */
export async function createDraftFromSubmission(id: string): Promise<void> {
  const member = await requireRole("editor");
  if (!UUID.test(id)) return;
  const supabase = await createStaffClient();
  const { data: sub } = await supabase
    .from("submissions")
    .select("*, submission_media ( storage_path, alt_text, sort_order )")
    .eq("id", id)
    .maybeSingle();
  if (!sub) redirect("/estudio/envios");
  if (sub.published_post_id) redirect(`/estudio/publicaciones/${sub.published_post_id}`);

  const base = slugify(sub.title, 90) || "proyecto";
  const { data: taken } = await supabase.from("posts").select("slug").like("slug", `${base}%`);
  const slug = taken?.some((t) => t.slug === base) ? `${base}-${crypto.randomUUID().slice(0, 4)}` : base;

  const { data: post, error } = await supabase
    .from("posts")
    .insert({
      title: sub.title,
      slug,
      type: "project",
      status: "draft",
      author_id: member.id,
      source_url: sub.project_url,
      source_name: sourceNameOf(sub.project_url),
      submission_id: sub.id,
    })
    .select("id")
    .single();
  if (error || !post) throw new Error(`No se pudo crear el borrador: ${error?.message}`);

  // Copy images into editorial/posts/{postId}/. Other files (PDF, MP4) stay in the submission.
  const media = [...sub.submission_media].sort((a, b) => a.sort_order - b.sort_order);
  const copied: { path: string; alt: string }[] = [];
  for (const m of media) {
    const ext = m.storage_path.split(".").pop()?.toLowerCase() ?? "";
    if (!["jpg", "jpeg", "png", "webp", "avif", "gif"].includes(ext)) continue;
    const to = `posts/${post.id}/${crypto.randomUUID()}.${ext}`;
    const { error: copyError } = await supabase.storage
      .from(buckets.submissions)
      .copy(m.storage_path, to, { destinationBucket: buckets.editorial });
    if (!copyError) copied.push({ path: to, alt: m.alt_text });
  }

  const paragraphs: BlockNode[] = sub.summary
    .split(/\n{2,}/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ type: "paragraph", content: [{ type: "text", text: t }] }));
  const images: BlockNode[] = copied.map((c) => ({ type: "image", attrs: { path: c.path, alt: c.alt } }));
  const credits = Array.isArray(sub.credits) ? (sub.credits as { name?: string; role?: string; url?: string }[]) : [];

  await Promise.all([
    supabase
      .from("posts")
      .update({
        body: { type: "doc", content: [...paragraphs, ...images] } as never,
        cover_path: copied[0]?.path ?? null,
        cover_alt: copied[0]?.alt ?? null,
      })
      .eq("id", post.id),
    sub.tag_ids.length ? supabase.from("post_tags").insert(sub.tag_ids.map((tag_id) => ({ post_id: post.id, tag_id }))) : null,
    sub.software_ids.length
      ? supabase.from("post_software").insert(sub.software_ids.map((software_id) => ({ post_id: post.id, software_id })))
      : null,
    credits.length
      ? supabase.from("post_credits").insert(
          credits
            .filter((c) => c.name?.trim())
            .map((c, i) => ({
              post_id: post.id,
              name: c.name!.trim().slice(0, 120),
              credit_role: c.role?.trim() || null,
              portfolio_url: c.url && /^https?:\/\//i.test(c.url) ? c.url : null,
              sort_order: i,
            })),
        )
      : null,
    supabase.from("submissions").update({ status: "accepted", published_post_id: post.id }).eq("id", sub.id),
  ]);

  redirect(`/estudio/publicaciones/${post.id}`);
}
