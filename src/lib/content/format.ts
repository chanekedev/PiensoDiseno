import type { PostType } from "./types";

export const postTypeLabel: Record<PostType, string> = {
  project: "Proyecto",
  case_study: "Caso de estudio",
  roundup: "Inspiración diaria",
  tutorial: "Tutorial",
  article: "Artículo",
  interview: "Entrevista",
};

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Madrid",
});

/** "14 dic 2026" */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso)).replace(".", "");
}
