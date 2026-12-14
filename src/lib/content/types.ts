import type { Enums } from "@/types/database";

/** An image ready for next/image: a public URL plus its intrinsic size. */
export type ImageAsset = {
  src: string;
  width: number;
  height: number;
  alt: string;
  /** CSS object-position, e.g. "50% 40%", to keep the subject in a crop. */
  position?: string;
  /** Tiny base64 placeholder (post_media.blur_data_url). */
  blurDataURL?: string | null;
};

export type CollectionRef = {
  slug: string;
  name: string;
};

export type PostType = Enums<"post_type">;

/** What a card needs to show a post. Built from posts + post_tags + post_credits. */
export type PostSummary = {
  slug: string;
  title: string;
  type: PostType;
  dek?: string | null;
  cover: ImageAsset | null;
  publishedAt: string;
  collections: CollectionRef[];
  /** Studio or source shown under the title ("Pentagram"). */
  credit?: string | null;
  sponsored?: boolean;
  featured?: boolean;
};

/** One image in the lightbox, with its caption and who made it. */
export type LightboxItem = ImageAsset & {
  caption?: string | null;
  credit?: string | null;
};

export type SocialLink = {
  label: string;
  href: string;
};
