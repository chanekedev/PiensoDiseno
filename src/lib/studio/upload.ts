"use client";

import { EDITORIAL_IMAGE, prepareImage } from "@/lib/images/prepare";
import { buckets, publicUrl, storagePaths } from "@/lib/storage";
import { getBrowserClient } from "@/lib/supabase/browser";

export type UploadedImage = { path: string; src: string; width: number; height: number; blur: string | null };

/** Intrinsic size plus a 16px-wide JPEG data URL used as the blur placeholder. */
async function measure(file: File): Promise<{ width: number; height: number; blur: string | null }> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  let blur: string | null = null;
  try {
    const w = 16;
    const h = Math.max(1, Math.round((height / width) * w));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, w, h);
    blur = canvas.toDataURL("image/jpeg", 0.6);
  } catch {
    blur = null;
  }
  bitmap.close();
  return { width, height, blur };
}

/** Shrinks, then uploads an image to editorial/posts/{postId}/ (RLS: whoever can edit the post). */
export async function uploadPostImage(postId: string, original: File): Promise<UploadedImage> {
  if (!original.type.startsWith("image/")) throw new Error("Ese archivo no es una imagen.");
  if (original.size > 25 * 1024 * 1024) throw new Error("La imagen supera 25 MB.");
  const file = await prepareImage(original, EDITORIAL_IMAGE);
  const dims = await measure(file);
  const path = storagePaths.postImage(postId, file.name);
  const { error } = await getBrowserClient()
    .storage.from(buckets.editorial)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`);
  return { path, src: publicUrl("editorial", path), ...dims };
}

/** Uploads a downloadable file to downloads/posts/{postId}/ and records it. */
export async function uploadAttachment(postId: string, file: File, description: string) {
  if (file.size > 200 * 1024 * 1024) throw new Error("El archivo supera 200 MB.");
  const supabase = getBrowserClient();
  const path = storagePaths.postDownload(postId, file.name);
  const { error } = await supabase.storage
    .from(buckets.downloads)
    .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
  if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`);
  const { data, error: rowError } = await supabase
    .from("post_attachments")
    .insert({
      post_id: postId,
      storage_path: path,
      file_name: file.name,
      mime_type: file.type || null,
      size_bytes: file.size,
      description: description.trim() || null,
    })
    .select("id, file_name, description, size_bytes, storage_path")
    .single();
  if (rowError) throw new Error(`No se pudo guardar el archivo: ${rowError.message}`);
  return data;
}
