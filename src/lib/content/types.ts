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

export type SoftwareRef = { slug: string; name: string };

export type CreditLine = {
  name: string;
  role: string | null;
  links: SocialLink[];
};

export type AuthorRef = {
  username: string;
  displayName: string;
  bio: string | null;
  avatar: ImageAsset | null;
  links: SocialLink[];
};

export type Attachment = {
  id: string;
  fileName: string;
  description: string | null;
  sizeBytes: number | null;
};

/** Everything the reader page needs. */
export type PostDetail = PostSummary & {
  id: string;
  body: BlockDoc;
  readingMinutes: number;
  updatedAt: string;
  author: AuthorRef | null;
  credits: CreditLine[];
  software: SoftwareRef[];
  attachments: Attachment[];
  source: { name: string | null; url: string } | null;
  sponsor: { name: string; url: string } | null;
  seo: {
    title: string | null;
    description: string | null;
    image: ImageAsset | null;
    canonical: string | null;
    noindex: boolean;
  };
};

/* Block document: the Tiptap/ProseMirror JSON stored in posts.body. */
export type BlockMark = { type: string; attrs?: Record<string, unknown> };
export type BlockNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: BlockNode[];
  text?: string;
  marks?: BlockMark[];
};
export type BlockDoc = { type: "doc"; content?: BlockNode[] };

export type Page<T> = { items: T[]; total: number; page: number; pageCount: number };
