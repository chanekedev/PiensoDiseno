import { getFeedItems } from "@/lib/content/queries";
import { siteUrl } from "@/lib/env";
import { postTypeLabel } from "@/lib/content/format";
import { routes } from "@/lib/routes";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** RSS 2.0 with the 30 newest posts. Also what newsletter tools read for RSS campaigns. */
export async function GET() {
  const items = await getFeedItems(30);
  const base = siteUrl();
  const abs = (path: string) => new URL(path, base).toString();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
<title>Pienso Diseño</title>
<link>${esc(abs("/"))}</link>
<description>Inspiración diaria de diseño gráfico, branding, tipografía, ilustración e IA aplicada al diseño.</description>
<language>es</language>
<atom:link href="${esc(abs(routes.rss))}" rel="self" type="application/rss+xml"/>
${items
  .map((p) => {
    const url = abs(routes.post(p.slug));
    return `<item>
<title>${esc(p.title)}</title>
<link>${esc(url)}</link>
<guid isPermaLink="true">${esc(url)}</guid>
<pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>
<category>${esc(postTypeLabel[p.type])}</category>
${p.collections.map((c) => `<category>${esc(c.name)}</category>`).join("")}
${p.dek ? `<description>${esc(p.dek)}</description>` : ""}
${p.cover ? `<media:content url="${esc(p.cover.src)}" medium="image" width="${p.cover.width}" height="${p.cover.height}"/>` : ""}
</item>`;
  })
  .join("\n")}
</channel>
</rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
