/**
 * Every internal URL in one place. Posts live at the root (/<slug>), like a
 * magazine; the static sections below are reserved and take precedence.
 */
export const routes = {
  home: "/",
  /** Page 2+ of the home feed. */
  page: (n: number) => (n <= 1 ? "/" : `/pagina/${n}`),
  post: (slug: string) => `/${slug}`,
  collections: "/colecciones",
  collection: (slug: string, page = 1) =>
    page <= 1 ? `/colecciones/${slug}` : `/colecciones/${slug}/pagina/${page}`,
  search: (params?: { q?: string; programa?: string; tipo?: string; coleccion?: string; pagina?: number }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set("q", params.q);
    if (params?.programa) qs.set("programa", params.programa);
    if (params?.tipo) qs.set("tipo", params.tipo);
    if (params?.coleccion) qs.set("coleccion", params.coleccion);
    if (params?.pagina && params.pagina > 1) qs.set("pagina", String(params.pagina));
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
  download: (attachmentId: string) => `/api/descargas/${attachmentId}`,
  studio: {
    home: "/estudio",
    signIn: "/estudio/acceso",
    password: "/estudio/clave",
    posts: "/estudio/publicaciones",
    post: (id: string) => `/estudio/publicaciones/${id}`,
    submissions: "/estudio/envios",
    submission: (id: string) => `/estudio/envios/${id}`,
    team: "/estudio/equipo",
  },
} as const;

/** Slugs a post may not take, because a section already lives there. */
/** Mirrors posts_slug_not_reserved in supabase/migrations/0002_covers_and_reserved_slugs.sql. */
export const reservedSlugs = [
  "colecciones", "buscar", "autores", "publica-tu-proyecto", "sobre", "publicidad",
  "privacidad", "estudio", "api", "componentes", "pagina", "rss", "sitemap", "robots",
  "icon", "favicon", "preview",
] as const;
