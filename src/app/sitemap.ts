import type { MetadataRoute } from "next";

import { getCollections, getSitemapEntries } from "@/lib/content/queries";
import { siteUrl } from "@/lib/env";
import { routes } from "@/lib/routes";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const abs = (path: string) => new URL(path, base).toString();
  const [posts, collections] = await Promise.all([getSitemapEntries(), getCollections()]);
  return [
    { url: abs(routes.home), changeFrequency: "daily", priority: 1 },
    { url: abs(routes.collections), changeFrequency: "weekly", priority: 0.6 },
    ...collections.map((c) => ({ url: abs(routes.collection(c.slug)), changeFrequency: "daily" as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: abs(routes.post(p.slug)), lastModified: p.updatedAt, priority: 0.8 })),
    { url: abs(routes.submit), changeFrequency: "yearly", priority: 0.4 },
    { url: abs(routes.about), changeFrequency: "yearly", priority: 0.3 },
    { url: abs(routes.advertising), changeFrequency: "yearly", priority: 0.3 },
  ];
}
