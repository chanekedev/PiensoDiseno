import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PostEditor } from "@/components/studio/post-editor";
import { hasRole, requireRole } from "@/lib/auth/staff";
import { routes } from "@/lib/routes";
import { createStaffClient } from "@/lib/supabase/server";

import { loadPostForEditing } from "./load";

export const metadata: Metadata = { title: "Editar publicación" };

async function Editor({ params }: { params: PageProps<"/estudio/publicaciones/[id]">["params"] }) {
  const member = await requireRole("author");
  const { id } = await params;
  const loaded = await loadPostForEditing(id);
  if (!loaded) notFound();
  const isEditor = hasRole(member, "editor");

  const supabase = await createStaffClient();
  const [{ data: collections }, { data: software }, sponsorsRes] = await Promise.all([
    supabase.from("tags").select("id, name").eq("is_collection", true).order("sort_order"),
    supabase.from("software").select("id, name").order("sort_order"),
    isEditor ? supabase.from("sponsors").select("id, name").order("name") : Promise.resolve({ data: [] }),
  ]);

  return (
    <main id="contenido" className="shell grid gap-4 pb-24 pt-6">
      <nav aria-label="Ruta" className="text-sm">
        <Link href={routes.studio.posts} className="underline is-hover:no-underline">
          Publicaciones
        </Link>
      </nav>
      <PostEditor
        initial={loaded.payload}
        updatedAt={loaded.updatedAt}
        attachments={loaded.attachments}
        isEditor={isEditor}
        collections={collections ?? []}
        software={software ?? []}
        sponsors={sponsorsRes.data ?? []}
      />
    </main>
  );
}

export default function EditPostPage(props: PageProps<"/estudio/publicaciones/[id]">) {
  return (
    <Suspense fallback={<div className="shell min-h-[60vh] py-10" aria-busy="true" />}>
      <Editor params={props.params} />
    </Suspense>
  );
}
