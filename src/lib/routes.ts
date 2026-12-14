/**
 * Every internal URL in one place. Posts live at the root (/<slug>), like a
 * magazine; the static sections below are reserved and take precedence.
 */
export const routes = {
  home: "/",
  post: (slug: string) => `/${slug}`,
  collections: "/colecciones",
  collection: (slug: string) => `/colecciones/${slug}`,
  search: (params?: { q?: string; programa?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set("q", params.q);
    if (params?.programa) qs.set("programa", params.programa);
    const s = qs.toString();
    return s ? `/buscar?${s}` : "/buscar";
  },
  software: (slug: string) => `/buscar?programa=${encodeURIComponent(slug)}`,
  author: (username: string) => `/autores/${username}`,
  submit: "/publica-tu-proyecto",
  about: "/sobre",
  advertising: "/publicidad",
  privacy: "/privacidad",
  rss: "/rss.xml",
} as const;

/** Slugs a post may not take, because a section already lives there. */
export const reservedSlugs = [
  "colecciones", "buscar", "autores", "publica-tu-proyecto", "sobre", "publicidad",
  "privacidad", "estudio", "api", "componentes", "rss.xml", "sitemap.xml", "robots.txt",
] as const;
