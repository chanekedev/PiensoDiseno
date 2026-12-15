"use client";

/**
 * Shrinks large photos in the browser before they are uploaded, so storage,
 * bandwidth and the image optimizer all work on sensible files. GIFs (may be
 * animated) and SVGs are left untouched, and so is anything the browser
 * cannot decode. The result is only used when it is actually smaller.
 */

export type PrepareOptions = {
  /** Longest side, in px, after resizing. */
  maxSide: number;
  /** Files below this size and within maxSide are uploaded as they are. */
  keepUnderBytes: number;
  /** Encoder quality, 0 to 1. */
  quality: number;
};

/** Editorial images: wide enough for a 2x full-bleed hero. */
export const EDITORIAL_IMAGE: PrepareOptions = { maxSide: 2560, keepUnderBytes: 900 * 1024, quality: 0.86 };
/** Reader submissions: a little more headroom, since the team may crop them. */
export const SUBMISSION_IMAGE: PrepareOptions = { maxSide: 3200, keepUnderBytes: 1500 * 1024, quality: 0.9 };

const RESIZABLE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function renamed(name: string, ext: string): string {
  const base = name.replace(/\.[^.]+$/, "") || "imagen";
  return `${base}.${ext}`;
}

export async function prepareImage(file: File, options: PrepareOptions): Promise<File> {
  if (!RESIZABLE.has(file.type)) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file); // applies EXIF orientation
  } catch {
    return file;
  }

  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    if (longest <= options.maxSide && file.size <= options.keepUnderBytes) return file;

    const scale = Math.min(1, options.maxSide / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    // WebP keeps transparency; browsers that cannot encode it hand back PNG,
    // in which case photos go to JPEG and transparent PNGs stay as they were.
    let blob = await toBlob(canvas, "image/webp", options.quality);
    let ext = "webp";
    if (!blob || blob.type !== "image/webp") {
      if (file.type === "image/png") return file;
      blob = await toBlob(canvas, "image/jpeg", options.quality);
      ext = "jpg";
    }
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], renamed(file.name, ext), { type: blob.type, lastModified: file.lastModified });
  } finally {
    bitmap.close();
  }
}
