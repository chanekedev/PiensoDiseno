"use server";

import { createHmac, timingSafeEqual } from "node:crypto";

import { headers } from "next/headers";

import { supabaseSecretKey } from "@/lib/env.server";
import { createSubmissionUpload } from "@/lib/storage.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SUBMISSION_LIMITS, validateSubmission, type SubmissionErrors, type SubmissionInput } from "@/lib/submissions";

/*
 * Two steps, because files go straight from the browser to private Storage:
 *  1. startSubmission validates, saves the submission and returns one signed
 *     upload URL per file, plus a ticket (HMAC of the id and the paths).
 *  2. After uploading, finishSubmission records each file with its alt text.
 *     The ticket proves the paths are the ones we handed out.
 * Nothing here trusts the browser: every check runs again on the server.
 */

export type StartResult =
  | { ok: true; id: string; ticket: string; uploads: { path: string; token: string }[] }
  | { ok: false; errors: SubmissionErrors };

export type FinishResult = { ok: true } | { ok: false; error: string };

function sign(id: string, paths: string[]): string {
  return createHmac("sha256", supabaseSecretKey()).update(`submission:${id}:${paths.join("|")}`).digest("base64url");
}

const GENERIC = "No pudimos guardar el envío. Inténtalo otra vez en unos minutos.";

/**
 * A stable, non-reversible fingerprint of the sender's connection. Only the
 * HMAC is stored. The first X-Forwarded-For entry is the client on Vercel and
 * most proxies; if a host lets it be spoofed, the global cap still holds.
 */
async function clientHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "desconocido";
  return createHmac("sha256", supabaseSecretKey()).update(`client:${ip}`).digest("base64url").slice(0, 43);
}

type Admin = ReturnType<typeof createAdminClient>;

async function countSince(supabase: Admin, hours: number, hash?: string): Promise<number> {
  let q = supabase
    .from("submissions")
    .select("id", { count: "exact", head: true })
    .gte("created_at", new Date(Date.now() - hours * 3600 * 1000).toISOString());
  if (hash) q = q.eq("client_hash", hash);
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}

/** Returns a message when this sender, or everyone together, has sent too much lately. */
async function overLimit(supabase: Admin, hash: string): Promise<string | null> {
  const [hour, day, all] = await Promise.all([
    countSince(supabase, 1, hash),
    countSince(supabase, 24, hash),
    countSince(supabase, 1),
  ]);
  if (hour >= SUBMISSION_LIMITS.perClientPerHour || day >= SUBMISSION_LIMITS.perClientPerDay) {
    return "Ya recibimos varios envíos desde tu conexión. Si te falta alguno, escríbenos o vuelve a intentarlo mañana.";
  }
  if (all >= SUBMISSION_LIMITS.allPerHour) return "Estamos recibiendo muchos envíos ahora mismo. Inténtalo de nuevo en una hora.";
  return null;
}

export async function startSubmission(input: SubmissionInput): Promise<StartResult> {
  // Bots: a filled honeypot or an instant submit gets a quiet, believable failure.
  if (input.website.trim() || Date.now() - input.startedAt < SUBMISSION_LIMITS.minSecondsOnForm * 1000) {
    return { ok: false, errors: { form: GENERIC } };
  }

  const errors = validateSubmission(input);
  if (Object.keys(errors).length) return { ok: false, errors };

  const supabase = createAdminClient();

  const hash = await clientHash();
  const limited = await overLimit(supabase, hash).catch((e: unknown) => {
    console.error("startSubmission limit", e);
    return GENERIC;
  });
  if (limited) return { ok: false, errors: { form: limited } };

  // Turn collection and software slugs into ids, ignoring anything unknown.
  const [{ data: tags }, { data: software }] = await Promise.all([
    input.collections.length
      ? supabase.from("tags").select("id").eq("is_collection", true).in("slug", input.collections)
      : Promise.resolve({ data: [] as { id: number }[] }),
    input.software.length
      ? supabase.from("software").select("id").in("slug", input.software)
      : Promise.resolve({ data: [] as { id: number }[] }),
  ]);

  const { data: row, error } = await supabase
    .from("submissions")
    .insert({
      contact_name: input.contactName.trim(),
      contact_email: input.contactEmail.trim(),
      studio_name: input.studioName.trim() || null,
      title: input.title.trim(),
      project_url: input.projectUrl.trim(),
      summary: input.summary.trim(),
      credits: input.credits.map((c) => ({ name: c.name.trim(), role: c.role.trim(), url: c.url.trim() })),
      tag_ids: (tags ?? []).map((t) => t.id),
      software_ids: (software ?? []).map((s) => s.id),
      rights_confirmed: true,
      client_hash: hash,
    })
    .select("id")
    .single();
  if (error || !row) {
    console.error("startSubmission insert", error);
    return { ok: false, errors: { form: GENERIC } };
  }

  try {
    const uploads = await Promise.all(
      input.files.map(async (f) => {
        const u = await createSubmissionUpload(row.id, f);
        return { path: u.path, token: u.token };
      }),
    );
    return { ok: true, id: row.id, ticket: sign(row.id, uploads.map((u) => u.path)), uploads };
  } catch (e) {
    console.error("startSubmission uploads", e);
    await supabase.from("submissions").delete().eq("id", row.id);
    return { ok: false, errors: { form: GENERIC } };
  }
}

export async function finishSubmission(input: {
  id: string;
  ticket: string;
  files: { path: string; alt: string }[];
}): Promise<FinishResult> {
  const paths = input.files.map((f) => f.path);
  const expected = Buffer.from(sign(input.id, paths));
  const given = Buffer.from(input.ticket);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, error: GENERIC };
  }
  if (input.files.some((f) => !f.alt.trim() || f.alt.length > 500)) {
    return { ok: false, error: "Cada imagen necesita una descripción breve." };
  }

  const supabase = createAdminClient();

  // Record only files that actually reached Storage.
  const { data: objects, error: listError } = await supabase.storage.from("submissions").list(input.id, { limit: 100 });
  if (listError) {
    console.error("finishSubmission list", listError);
    return { ok: false, error: GENERIC };
  }
  const present = new Set((objects ?? []).map((o) => `${input.id}/${o.name}`));
  const rows = input.files
    .map((f, i) => ({ submission_id: input.id, storage_path: f.path, alt_text: f.alt.trim(), sort_order: i }))
    .filter((r) => present.has(r.storage_path));
  if (!rows.length) return { ok: false, error: "No nos llegó ningún archivo. Revisa tu conexión e inténtalo de nuevo." };

  const { error } = await supabase.from("submission_media").upsert(rows, { onConflict: "storage_path" });
  if (error) {
    console.error("finishSubmission insert", error);
    return { ok: false, error: GENERIC };
  }
  return { ok: true };
}
