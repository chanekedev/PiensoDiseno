import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { getCollections } from "@/lib/content/queries";
import { seedCollections } from "@/lib/content/seed";

/** Every public page: the bar, the page, the footer. Collections come from the database. */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const fromDb = await getCollections();
  const collections = fromDb.length ? fromDb.map(({ slug, name }) => ({ slug, name })) : seedCollections;
  return (
    <>
      <SiteNav collections={collections} />
      {children}
      <SiteFooter collections={collections} />
    </>
  );
}
