import Link from "next/link";

import { buttonClass } from "@/components/ui/button";

/**
 * Older / newer links with the position in words. Plain links (crawlable,
 * work without JS); the missing side is simply not rendered.
 */
export function Pagination({
  page,
  pageCount,
  href,
}: {
  page: number;
  pageCount: number;
  href: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-8">
      <p className="num text-sm text-muted">
        Página {page} de {pageCount}
      </p>
      <div className="flex flex-wrap gap-3">
        {page > 1 ? (
          <Link href={href(page - 1)} rel="prev" className={buttonClass("quiet")}>
            Más recientes
          </Link>
        ) : null}
        {page < pageCount ? (
          <Link href={href(page + 1)} rel="next" className={buttonClass("primary")}>
            Publicaciones anteriores
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/** Parses a page segment ("2"), or null when it is not a page number worth serving. */
export function parsePage(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === undefined) return 1;
  if (!/^[1-9][0-9]{0,3}$/.test(raw)) return null;
  return Number(raw);
}
