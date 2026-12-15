import { NextResponse } from "next/server";

import { isSupabaseConfigured } from "@/lib/env";
import { publicUrl } from "@/lib/storage";
import { createPublicClient } from "@/lib/supabase/public";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Counts a download, then sends the reader to the file. RLS only returns
 * attachments of published posts, and register_download ignores the rest.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/descargas/[id]">) {
  const { id } = await params;
  if (!UUID.test(id) || !isSupabaseConfigured()) return new NextResponse("No encontrado", { status: 404 });

  const supabase = createPublicClient();
  const { data } = await supabase.from("post_attachments").select("storage_path").eq("id", id).maybeSingle();
  if (!data) return new NextResponse("No encontrado", { status: 404 });

  await supabase.rpc("register_download", { p_attachment_id: id });
  return NextResponse.redirect(publicUrl("downloads", data.storage_path), {
    status: 302,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
