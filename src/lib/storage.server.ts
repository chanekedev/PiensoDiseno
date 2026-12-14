import "server-only";

import { buckets, storagePaths } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStaffClient } from "@/lib/supabase/server";

const SUBMISSION_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "application/pdf", "video/mp4"]);
const MAX_SUBMISSION_BYTES = 20 * 1024 * 1024;

/**
 * Signed upload URL for the public submission form. The visitor's browser
 * uploads straight to Storage with this token (valid 2 hours, one path), so
 * large files never pass through our server and visitors need no account.
 * Call only after the form route has validated the submission and its captcha.
 */
export async function createSubmissionUpload(
  submissionId: string,
  file: { name: string; type: string; size: number },
) {
  if (!SUBMISSION_TYPES.has(file.type)) throw new Error("Tipo de archivo no admitido");
  if (file.size > MAX_SUBMISSION_BYTES) throw new Error("El archivo supera 20 MB");

  const path = storagePaths.submissionFile(submissionId, file.name);
  const { data, error } = await createAdminClient()
    .storage.from(buckets.submissions)
    .createSignedUploadUrl(path);
  if (error) throw error;
  return { path, token: data.token, signedUrl: data.signedUrl };
}

/** Short-lived link for editors reviewing a submission (RLS: editors only). */
export async function createSubmissionPreviewUrl(path: string, expiresInSeconds = 600) {
  const supabase = await createStaffClient();
  const { data, error } = await supabase.storage
    .from(buckets.submissions)
    .createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}
