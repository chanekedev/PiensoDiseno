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

/** "2,4 MB" */
export function formatBytes(bytes: number | null | undefined): string | null {
  if (!bytes) return null;
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let u = 0;
  while (n >= 1024 && u < units.length - 1) {
    n /= 1024;
    u++;
  }
  return `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: u ? 1 : 0 }).format(n)} ${units[u]}`;
}
