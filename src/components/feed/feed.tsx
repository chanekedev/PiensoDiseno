import { MasonryGrid } from "@/components/editorial/masonry-grid";
import { PostCard } from "@/components/editorial/post-card";
import type { Page, PostSummary } from "@/lib/content/types";

import { Pagination } from "./pagination";

/** A masonry page of posts with its pagination, or a plain sentence when there is nothing yet. */
export function Feed({
  page,
  href,
  label,
  empty = "Todavía no hay publicaciones aquí.",
  priorityCount = 0,
}: {
  page: Page<PostSummary>;
  href: (page: number) => string;
  label: string;
  empty?: string;
  /** Cards above the fold load eagerly. */
  priorityCount?: number;
}) {
  if (page.items.length === 0) {
    return <p className="text-lg text-ink-2">{empty}</p>;
  }
  return (
    <div className="grid gap-12">
      <MasonryGrid label={label}>
        {page.items.map((post, i) => (
          <PostCard key={post.slug} post={post} priority={i < priorityCount} />
        ))}
      </MasonryGrid>
      <Pagination page={page.page} pageCount={page.pageCount} href={href} />
    </div>
  );
}

/** Stand-in while a feed streams in: the grid's frame, no fake cards. */
export function FeedFallback() {
  return <div aria-busy="true" aria-label="Cargando publicaciones" className="min-h-[60vh]" />;
}
