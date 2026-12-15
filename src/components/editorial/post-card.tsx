import Image from "next/image";
import Link from "next/link";

import { CollectionTag, PostLabel } from "@/components/editorial/tags";
import { formatDate, postTypeLabel } from "@/lib/content/format";
import type { PostSummary } from "@/lib/content/types";
import { routes } from "@/lib/routes";

/*
 * One post, three ways:
 *  - tile: masonry grids. The image keeps its own proportions, the work is the point.
 *  - lead: the featured story on the home page, image and title side by side from 60rem.
 *  - row:  a numbered index line ("Lo más visto"), no image.
 *
 * The title link is stretched over the whole card (::after), so the card is one
 * target; collection links sit above it and stay separately clickable. Hover and
 * focus underline the title; the image never zooms.
 */

type CardState = "hover" | "focus" | "active";

const titleLink =
  "no-underline decoration-1 underline-offset-[0.14em] outline-none " +
  "after:absolute after:inset-0 after:z-(--z-base) after:content-[''] " +
  "group-hover:underline group-has-[a[data-stretched]:focus-visible]:underline " +
  "group-data-[force~=hover]:underline group-data-[force~=focus]:underline";

const cardFrame =
  "group relative " +
  /* the focus ring belongs to the whole card, since the whole card is the link */
  "has-[a[data-stretched]:focus-visible]:outline-2 has-[a[data-stretched]:focus-visible]:outline-offset-4 has-[a[data-stretched]:focus-visible]:outline-focus " +
  "data-[force~=focus]:outline-2 data-[force~=focus]:outline-offset-4 data-[force~=focus]:outline-focus " +
  "active:[&_img]:opacity-90 data-[force~=active]:[&_img]:opacity-90";

const tileSizes = "(min-width: 90rem) 330px, (min-width: 75rem) 25vw, (min-width: 40rem) 50vw, 100vw";

function Meta({ post }: { post: PostSummary }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      {post.sponsored ? <PostLabel tone="disclosure">Patrocinado</PostLabel> : null}
      <span>{postTypeLabel[post.type]}</span>
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
    </p>
  );
}

function Collections({ post, max = 2 }: { post: PostSummary; max?: number }) {
  if (post.collections.length === 0) return null;
  return (
    <ul role="list" className="relative z-(--z-raised) m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      {post.collections.slice(0, max).map((c) => (
        <li key={c.slug}>
          <CollectionTag collection={c} />
        </li>
      ))}
    </ul>
  );
}

function Cover({
  post,
  sizes,
  aspect,
  priority = false,
}: {
  post: PostSummary;
  sizes: string;
  /** Force a crop ("4 / 3"); omit to keep the image's own ratio. */
  aspect?: string;
  priority?: boolean;
}) {
  const cover = post.cover;
  if (!cover) {
    return <div data-slot="cover" aria-hidden className="aspect-[4/3] w-full" />;
  }
  const ratio = aspect ?? `${cover.width} / ${cover.height}`;
  return (
    <div data-slot="cover" className="w-full transition-opacity duration-(--dur-short)" style={{ aspectRatio: ratio }}>
      <Image
        src={cover.src}
        alt={cover.alt}
        fill
        sizes={sizes}
        priority={priority}
        placeholder={cover.blurDataURL ? "blur" : "empty"}
        blurDataURL={cover.blurDataURL ?? undefined}
        style={{ objectPosition: cover.position ?? "50% 50%" }}
      />
    </div>
  );
}

export function PostCard({
  post,
  variant = "tile",
  index,
  headingLevel = 3,
  priority = false,
  aspect,
  forceState,
}: {
  post: PostSummary;
  variant?: "tile" | "lead" | "row";
  /** Crop tiles to one ratio ("3 / 2") where a row should line up; masonry leaves it unset. */
  aspect?: string;
  /** Position in a ranked list, for the row variant. */
  index?: number;
  headingLevel?: 2 | 3;
  priority?: boolean;
  forceState?: CardState;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const href = routes.post(post.slug);

  if (variant === "row") {
    return (
      <article className={`${cardFrame} grid grid-cols-[3ch_minmax(0,1fr)] gap-x-4 border-t border-rule py-5`} data-force={forceState}>
        {index !== undefined ? (
          <span aria-hidden className="num text-lg font-bold leading-tight text-muted">
            {index}
          </span>
        ) : (
          <span aria-hidden />
        )}
        <div className="grid gap-2">
          <H className="max-w-none text-lg leading-snug">
            <Link href={href} data-stretched className={titleLink}>
              {post.title}
            </Link>
          </H>
          <Meta post={post} />
        </div>
      </article>
    );
  }

  if (variant === "lead") {
    return (
      <article
        className={`${cardFrame} grid gap-6 min-[60rem]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] min-[60rem]:items-end min-[60rem]:gap-10`}
        data-force={forceState}
      >
        <Cover post={post} aspect="3 / 2" priority={priority} sizes="(min-width: 90rem) 820px, (min-width: 60rem) 58vw, 100vw" />
        <div className="grid gap-4">
          <Meta post={post} />
          <H className="text-section">
            <Link href={href} data-stretched className={titleLink}>
              {post.title}
            </Link>
          </H>
          {post.dek ? <p className="lead text-ink-2">{post.dek}</p> : null}
          {post.credit ? <p className="text-md">{post.credit}</p> : null}
          <Collections post={post} max={3} />
        </div>
      </article>
    );
  }

  return (
    <article className={`${cardFrame} grid gap-3`} data-force={forceState}>
      <Cover post={post} priority={priority} sizes={tileSizes} aspect={aspect} />
      <div className="grid gap-2">
        <Meta post={post} />
        <H className="text-title">
          <Link href={href} data-stretched className={titleLink}>
            {post.title}
          </Link>
        </H>
        {post.credit ? <p className="text-sm text-ink-2">{post.credit}</p> : null}
        <Collections post={post} />
      </div>
    </article>
  );
}
