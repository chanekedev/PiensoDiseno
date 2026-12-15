/** "Mi Proyecto Ñandú" -> "mi-proyecto-nandu". Shared by the studio and its Server Actions. */
export function slugify(s: string, max = 100): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, max)
    .replace(/^-+|-+$/g, "");
}

/** Placeholder slug given to a post created from the studio before it has a title. */
export const DRAFT_SLUG_PREFIX = "borrador-";
