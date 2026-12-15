import Image from "next/image";
import type { ReactNode } from "react";

import { LightboxTrigger } from "@/components/editorial/lightbox";
import { isSupabaseConfigured, supabaseUrl } from "@/lib/env";
import type { BlockDoc, BlockMark, BlockNode, LightboxItem } from "@/lib/content/types";
import { publicUrl } from "@/lib/storage";

import { CopyButton } from "./copy-button";

/*
 * Server renderer for the post body (Tiptap/ProseMirror JSON). No editor code
 * ships to readers. Supported blocks: paragraph, heading (2-4), lists,
 * blockquote, code block, rule, image, prompt (with copy), embed
 * (YouTube/Vimeo). Unknown blocks render their text content, never raw JSON.
 *
 * Images only come from our own Storage (attrs.path, or a URL on our
 * Supabase host), because next/image only optimises those.
 */

const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v : undefined);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);

/** Resolve an image node to a servable asset, or null if it points somewhere we do not serve. */
export function imageOf(node: BlockNode): LightboxItem | null {
  const a = node.attrs ?? {};
  const path = str(a.path);
  let src: string | undefined;
  if (path) src = publicUrl("editorial", path);
  else {
    const raw = str(a.src);
    if (raw && isSupabaseConfigured() && raw.startsWith(`${supabaseUrl()}/storage/v1/object/public/`)) src = raw;
  }
  if (!src) return null;
  return {
    src,
    alt: str(a.alt) ?? "",
    width: num(a.width) ?? 1600,
    height: num(a.height) ?? 1067,
    caption: str(a.caption) ?? str(a.title) ?? null,
    credit: str(a.credit) ?? null,
    blurDataURL: str(a.blur) ?? null,
  };
}

/** Every body image in reading order: the lightbox's list. */
export function collectImages(doc: BlockDoc): LightboxItem[] {
  const out: LightboxItem[] = [];
  const walk = (nodes: BlockNode[] | undefined) => {
    for (const n of nodes ?? []) {
      if (n.type === "image") {
        const img = imageOf(n);
        if (img) out.push(img);
      }
      walk(n.content);
    }
  };
  walk(doc.content);
  return out;
}

export function plainText(nodes: BlockNode[] | undefined): string {
  return (nodes ?? []).map((n) => (n.type === "text" ? (n.text ?? "") : n.type === "hardBreak" ? "\n" : plainText(n.content))).join("");
}

function safeHref(v: unknown): string | null {
  const href = str(v);
  if (!href) return null;
  if (/^(https?:|mailto:)/i.test(href) || href.startsWith("/") || href.startsWith("#")) return href;
  return null;
}

function withMarks(text: ReactNode, marks: BlockMark[] | undefined, key: string): ReactNode {
  return (marks ?? []).reduce<ReactNode>((child, mark, i) => {
    const k = `${key}-${i}`;
    switch (mark.type) {
      case "bold":
        return <strong key={k}>{child}</strong>;
      case "italic":
        return <em key={k}>{child}</em>;
      case "strike":
        return <s key={k}>{child}</s>;
      case "underline":
        return <u key={k}>{child}</u>;
      case "code":
        return (
          <code key={k} className="rounded-[2px] bg-paper-2 px-1 font-outlier text-[0.9em]">
            {child}
          </code>
        );
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (!href) return child;
        const external = /^https?:/i.test(href);
        return (
          <a key={k} href={href} {...(external ? { rel: "noopener" } : {})} className="underline decoration-1 underline-offset-[0.16em] is-hover:decoration-2">
            {child}
          </a>
        );
      }
      default:
        return child;
    }
  }, text);
}

function embedSrc(url: string): { src: string; title: string } | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed)\/([\w-]{6,})/)?.[1];
      if (id && /^[\w-]{6,}$/.test(id)) return { src: `https://www.youtube-nocookie.com/embed/${id}`, title: "Vídeo de YouTube" };
    }
    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      if (/^[\w-]{6,}$/.test(id)) return { src: `https://www.youtube-nocookie.com/embed/${id}`, title: "Vídeo de YouTube" };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = u.pathname.match(/(\d{5,})/)?.[1];
      if (id) return { src: `https://player.vimeo.com/video/${id}?dnt=1`, title: "Vídeo de Vimeo" };
    }
  } catch {
    /* not a URL */
  }
  return null;
}

/* Widths: text sits in a reading column, figures run wider. */
const textCol = "mx-auto w-full max-w-[44rem]";
const wideCol = "mx-auto w-full max-w-[72rem]";

type Ctx = { images: LightboxItem[]; next: number };

function renderNodes(nodes: BlockNode[] | undefined, ctx: Ctx, keyBase: string): ReactNode[] {
  return (nodes ?? []).map((n, i) => renderNode(n, ctx, `${keyBase}.${i}`));
}

function renderNode(node: BlockNode, ctx: Ctx, key: string): ReactNode {
  const kids = () => renderNodes(node.content, ctx, key);
  switch (node.type) {
    case "text":
      return withMarks(node.text ?? "", node.marks, key);
    case "hardBreak":
      return <br key={key} />;
    case "paragraph":
      return node.content?.length ? (
        <p key={key} className={`${textCol} text-lead leading-[1.6]`}>
          {kids()}
        </p>
      ) : null;
    case "heading": {
      const level = node.attrs?.level === 3 ? 3 : node.attrs?.level === 4 ? 4 : 2;
      const cls = level === 2 ? "text-2xl mt-6" : level === 3 ? "text-xl mt-4" : "text-lg mt-2";
      const H = `h${level}` as "h2" | "h3" | "h4";
      return (
        <H key={key} className={`${textCol} max-w-[44rem] ${cls}`}>
          {kids()}
        </H>
      );
    }
    case "bulletList":
      return (
        <ul key={key} className={`${textCol} grid list-disc gap-2 pl-6 text-lead marker:text-muted`}>
          {kids()}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} start={num(node.attrs?.start)} className={`${textCol} grid list-decimal gap-2 pl-6 text-lead marker:text-muted`}>
          {kids()}
        </ol>
      );
    case "listItem":
      return (
        <li key={key} className="pl-1 [&>p]:m-0 [&>p]:max-w-none [&>p]:text-[length:inherit]">
          {kids()}
        </li>
      );
    case "blockquote":
      return (
        <blockquote key={key} className={`${textCol} m-0 border-l-2 border-ink pl-6 text-xl font-bold leading-snug [&>p]:text-[length:inherit] [&>p]:leading-[inherit]`}>
          {kids()}
        </blockquote>
      );
    case "horizontalRule":
      return <hr key={key} className={`${textCol} my-4 border-0 border-t border-rule`} />;
    case "codeBlock":
      return (
        <pre key={key} className={`${textCol} overflow-x-auto rounded-[4px] bg-paper-2 p-5 font-outlier text-sm leading-relaxed`}>
          <code>{plainText(node.content)}</code>
        </pre>
      );
    case "prompt": {
      const text = plainText(node.content);
      const tool = str(node.attrs?.tool);
      return (
        <figure key={key} className={`${textCol} m-0 grid gap-4 rounded-[4px] bg-ink p-5 text-paper min-[40rem]:p-6`}>
          <figcaption className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold">{tool ? `Prompt para ${tool}` : "Prompt"}</span>
            <CopyButton text={text} />
          </figcaption>
          <pre className="m-0 whitespace-pre-wrap break-words font-outlier text-md leading-relaxed">{text}</pre>
        </figure>
      );
    }
    case "image": {
      const img = imageOf(node);
      if (!img) return null;
      const index = ctx.images.findIndex((x, i) => i >= ctx.next && x.src === img.src);
      if (index >= 0) ctx.next = index + 1;
      const picture = (
        <Image
          src={img.src}
          alt={img.alt}
          width={img.width}
          height={img.height}
          sizes="(min-width: 80rem) 72rem, 100vw"
          placeholder={img.blurDataURL ? "blur" : "empty"}
          blurDataURL={img.blurDataURL ?? undefined}
          className="h-auto w-full"
        />
      );
      return (
        <figure key={key} className={`${wideCol} m-0 grid gap-3`}>
          {index >= 0 ? (
            <LightboxTrigger items={ctx.images} index={index}>
              {picture}
            </LightboxTrigger>
          ) : (
            picture
          )}
          {img.caption || img.credit ? (
            <figcaption className="grid max-w-[44rem] gap-1 text-sm text-muted">
              {img.caption ? <span className="text-ink-2">{img.caption}</span> : null}
              {img.credit ? <span>{img.credit}</span> : null}
            </figcaption>
          ) : null}
        </figure>
      );
    }
    case "embed": {
      const url = str(node.attrs?.url);
      const embed = url ? embedSrc(url) : null;
      if (!embed) {
        const href = safeHref(url);
        return href ? (
          <p key={key} className={textCol}>
            <a href={href} rel="noopener" className="underline">
              {href}
            </a>
          </p>
        ) : null;
      }
      return (
        <figure key={key} className={`${wideCol} m-0`}>
          <div className="relative aspect-video w-full bg-paper-2">
            <iframe
              src={embed.src}
              title={str(node.attrs?.title) ?? embed.title}
              loading="lazy"
              allow="accelerometer; encrypted-media; fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 size-full border-0"
            />
          </div>
        </figure>
      );
    }
    default:
      return node.content ? <div key={key}>{kids()}</div> : null;
  }
}

/** The post body. `images` is collectImages(doc), shared with the page's lightbox. */
export function Blocks({ doc, images }: { doc: BlockDoc; images: LightboxItem[] }) {
  const ctx: Ctx = { images, next: 0 };
  return <div className="grid gap-8">{renderNodes(doc.content, ctx, "b")}</div>;
}
