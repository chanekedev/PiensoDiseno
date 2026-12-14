import { supabaseUrl } from "@/lib/env";

/**
 * Storage buckets and path rules, mirroring supabase/migrations/0001_init.sql § 13.
 * RLS on storage.objects checks these exact path shapes, so always build paths
 * with the helpers below.
 */
export const buckets = {
  /** public · posts/{postId}/{file}: covers and image stacks */
  editorial: "editorial",
  /** public · posts/{postId}/{file}: tutorial freebies */
  downloads: "downloads",
  /** public · {userId}/{file}: team photos */
  avatars: "avatars",
  /** public · {file}: ad creatives */
  sponsors: "sponsors",
  /** private · {submissionId}/{file}: "Publica tu proyecto" uploads */
  submissions: "submissions",
} as const;

export type BucketId = (typeof buckets)[keyof typeof buckets];
export type PublicBucketId = Exclude<BucketId, "submissions">;

const EXTENSION = /^[a-z0-9]{1,5}$/;

function extensionOf(fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!EXTENSION.test(ext)) throw new Error(`Extensión de archivo no válida: ${fileName}`);
  return ext;
}

/** Random object name: paths are unguessable and never collide. */
function objectName(fileName: string): string {
  return `${crypto.randomUUID()}.${extensionOf(fileName)}`;
}

export const storagePaths = {
  postImage: (postId: string, fileName: string) => `posts/${postId}/${objectName(fileName)}`,
  /** Keeps the original name readable for the person downloading it. */
  postDownload: (postId: string, fileName: string) => {
    const safe = fileName
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .slice(-80);
    return `posts/${postId}/${crypto.randomUUID().slice(0, 8)}-${safe}`;
  },
  avatar: (userId: string, fileName: string) => `${userId}/${objectName(fileName)}`,
  sponsorCreative: (fileName: string) => objectName(fileName),
  submissionFile: (submissionId: string, fileName: string) => `${submissionId}/${objectName(fileName)}`,
} as const;

/**
 * Public URL of an object in a public bucket. Pass it to next/image, which
 * resizes and serves AVIF/WebP (the Supabase host is allowed in next.config.ts).
 */
export function publicUrl(bucket: PublicBucketId, path: string): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${supabaseUrl()}/storage/v1/object/public/${bucket}/${encoded}`;
}
