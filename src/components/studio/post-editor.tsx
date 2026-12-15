"use client";

import { ExternalLink, ImagePlus, Plus, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { deletePost, savePost, type PostPayload, type SaveResult } from "@/app/estudio/(panel)/publicaciones/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { formatBytes, postTypeLabel } from "@/lib/content/format";
import { DRAFT_SLUG_PREFIX, slugify } from "@/lib/content/slug";
import type { Attachment } from "@/lib/content/types";
import { routes } from "@/lib/routes";
import { buckets, publicUrl } from "@/lib/storage";
import { uploadAttachment, uploadPostImage } from "@/lib/studio/upload";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { Enums } from "@/types/database";

import { BodyEditor } from "./body-editor";
import { postStatusLabel, StatusPill } from "./ui";

type Errors = Extract<SaveResult, { ok: false }>["errors"];

export type EditorProps = {
  initial: PostPayload;
  isEditor: boolean;
  collections: { id: number; name: string }[];
  software: { id: number; name: string }[];
  sponsors: { id: string; name: string }[];
  attachments: (Attachment & { storagePath: string })[];
  updatedAt: string;
};

const label = "text-sm font-bold";
const smallButton =
  "relative inline-flex min-h-10 items-center gap-2 rounded-pill border border-rule bg-paper px-4 text-sm text-ink cursor-pointer " +
  "transition-[background-color,border-color] duration-(--dur-short) is-hover:border-ink is-hover:bg-paper-2 is-active:bg-paper-3 " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus is-disabled:cursor-not-allowed is-disabled:opacity-55";
const checkbox = "size-5 shrink-0 cursor-pointer accent-ink";

/** ISO -> the "YYYY-MM-DDTHH:mm" a datetime-local input shows, in the editor's own time zone. */
function toLocalInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-rule pt-6">
      <h2 className="text-lg">{title}</h2>
      {children}
    </section>
  );
}

function Err({ children }: { children?: string }) {
  return children ? <p className="text-sm text-error">{children}</p> : null;
}

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={`num text-sm ${value.length > max ? "text-error" : "text-muted"}`}>
      {value.length}/{max}
    </span>
  );
}

export function PostEditor({ initial, isEditor, collections, software, sponsors, attachments: initialFiles, updatedAt }: EditorProps) {
  const [post, setPost] = useState<PostPayload>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [saving, startSaving] = useTransition();
  const [notice, setNotice] = useState<string | null>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const [files, setFiles] = useState(initialFiles);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileDesc, setFileDesc] = useState("");
  const coverRef = useRef<HTMLInputElement>(null);
  const attachRef = useRef<HTMLInputElement>(null);
  const publishedStatus = useRef(initial.status);
  // The address follows the title until the post goes live or someone types one.
  const [slugFollowsTitle, setSlugFollowsTitle] = useState(
    initial.status !== "published" && (initial.slug.startsWith(DRAFT_SLUG_PREFIX) || initial.slug === slugify(initial.title)),
  );

  const set = useCallback(<K extends keyof PostPayload>(key: K, value: PostPayload[K]) => {
    setPost((p) => ({ ...p, [key]: value }));
    setDirty(true);
  }, []);

  const save = useCallback(
    (overrides: Partial<PostPayload> = {}) => {
      const next = { ...post, ...overrides };
      startSaving(async () => {
        const res = await savePost(next);
        if (res.ok) {
          setErrors({});
          setDirty(false);
          setSavedAt(res.savedAt);
          setPost((p) => ({ ...p, ...overrides, status: res.status, slug: res.slug }));
          publishedStatus.current = res.status;
          if (res.status === "published") setSlugFollowsTitle(false);
          setNotice(
            res.status === "published"
              ? "Guardado y publicado."
              : res.status === "in_review"
                ? "Guardado y enviado a revisión."
                : "Guardado.",
          );
        } else {
          setErrors(res.errors);
          setNotice(null);
          // Keep the status the server has, not the one we asked for.
          setPost((p) => ({ ...p, status: publishedStatus.current }));
        }
      });
    },
    [post],
  );

  // Cmd/Ctrl + S saves; leaving with unsaved changes asks first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [save, dirty]);

  // Covers copied from a submission arrive without a size: measure once so cards keep the real ratio.
  useEffect(() => {
    const cover = post.cover;
    if (!cover || cover.width) return;
    const img = new window.Image();
    img.onload = () =>
      setPost((p) => (p.cover && p.cover.path === cover.path ? { ...p, cover: { ...p.cover, width: img.naturalWidth, height: img.naturalHeight } } : p));
    img.src = publicUrl("editorial", cover.path);
    setDirty(true);
  }, [post.cover]);

  async function onCover(file: File | undefined) {
    if (!file) return;
    setCoverBusy(true);
    try {
      const img = await uploadPostImage(post.id, file);
      set("cover", { path: img.path, alt: post.cover?.alt ?? "", width: img.width, height: img.height, blur: img.blur });
    } catch (e) {
      setErrors((x) => ({ ...x, cover: e instanceof Error ? e.message : "No se pudo subir la portada." }));
    } finally {
      setCoverBusy(false);
    }
  }

  async function onAttach(file: File | undefined) {
    if (!file) return;
    setFileBusy(true);
    try {
      const row = await uploadAttachment(post.id, file, fileDesc);
      setFiles((f) => [...f, { id: row.id, fileName: row.file_name, description: row.description, sizeBytes: row.size_bytes, storagePath: row.storage_path }]);
      setFileDesc("");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "No se pudo subir el archivo.");
    } finally {
      setFileBusy(false);
    }
  }

  async function removeAttachment(id: string) {
    const supabase = getBrowserClient();
    const target = files.find((f) => f.id === id);
    const { error } = await supabase.from("post_attachments").delete().eq("id", id);
    if (error) return setNotice("No se pudo quitar el archivo.");
    if (target?.storagePath) await supabase.storage.from(buckets.downloads).remove([target.storagePath]);
    setFiles((f) => f.filter((x) => x.id !== id));
  }

  const isPublished = post.status === "published";
  const statusChoices: Enums<"post_status">[] = isEditor ? ["draft", "in_review", "published", "archived"] : ["draft", "in_review"];

  return (
    <div className="grid gap-8">
      {/* Action bar */}
      <div className="sticky top-16 z-(--z-sticky) -mx-(--gutter) flex flex-wrap items-center gap-3 border-b border-rule bg-paper px-(--gutter) py-3">
        <StatusPill attention={post.status === "in_review"}>{postStatusLabel[post.status]}</StatusPill>
        <span role="status" className="text-sm text-muted">
          {saving ? "Guardando…" : dirty ? "Cambios sin guardar" : notice ?? `Guardado ${new Date(savedAt).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}`}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Link href={`${routes.studio.post(post.id)}/vista`} target="_blank" className={smallButton}>
            Vista previa
          </Link>
          {isPublished ? (
            <Link href={routes.post(post.slug)} target="_blank" className={smallButton}>
              Ver en el sitio
              <ExternalLink aria-hidden size={14} strokeWidth={1.5} />
            </Link>
          ) : null}
          {!isEditor && post.status === "draft" ? (
            <Button variant="quiet" size="sm" loading={saving} disabled={saving} onClick={() => save({ status: "in_review" })}>
              Enviar a revisión
            </Button>
          ) : null}
          {isEditor && !isPublished ? (
            <Button variant="quiet" size="sm" loading={saving} disabled={saving} onClick={() => save({ status: "published" })}>
              Publicar
            </Button>
          ) : null}
          <Button size="sm" loading={saving} disabled={saving} onClick={() => save()}>
            Guardar
          </Button>
        </div>
      </div>

      {errors.form ? (
        <p role="alert" className="border-l-2 border-error pl-4">
          {errors.form}
        </p>
      ) : null}
      {Object.keys(errors).length && !errors.form ? (
        <p role="alert" className="border-l-2 border-error pl-4">
          Revisa los campos marcados antes de guardar.
        </p>
      ) : null}

      <div className="grid gap-10 min-[75rem]:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Main column */}
        <div className="grid content-start gap-6">
          <div className="grid gap-2">
            <label htmlFor="post-title" className="visually-hidden">
              Título
            </label>
            <textarea
              id="post-title"
              rows={2}
              value={post.title}
              onChange={(e) => {
                const title = e.target.value.replace(/\n/g, " ");
                set("title", title);
                if (slugFollowsTitle && slugify(title)) set("slug", slugify(title));
              }}
              placeholder="Título"
              aria-invalid={errors.title ? true : undefined}
              className="w-full resize-none border-0 border-b border-rule bg-transparent py-2 text-3xl font-bold leading-tight outline-none placeholder:text-muted focus-visible:border-ink aria-invalid:border-error"
            />
            <Err>{errors.title}</Err>
          </div>
          <div className="grid gap-2">
            <div className="flex items-baseline justify-between">
              <label htmlFor="post-dek" className={label}>
                Entradilla
              </label>
              <Counter value={post.dek} max={400} />
            </div>
            <textarea
              id="post-dek"
              rows={3}
              value={post.dek}
              onChange={(e) => set("dek", e.target.value)}
              aria-invalid={errors.dek ? true : undefined}
              className={`${inputClass} py-3`}
            />
            <Err>{errors.dek}</Err>
          </div>
          <div className="grid gap-2">
            <span className={label} id="post-body-label">
              Contenido
            </span>
            <BodyEditor postId={post.id} initial={initial.body} invalid={Boolean(errors.body)} onChange={(doc) => set("body", doc)} />
            <Err>{errors.body}</Err>
          </div>
        </div>

        {/* Sidebar */}
        <aside aria-label="Ajustes de la publicación" className="grid content-start gap-6">
          <Box title="Publicación">
            <div className="grid gap-2">
              <label htmlFor="post-status" className={label}>
                Estado
              </label>
              <select id="post-status" value={post.status} onChange={(e) => set("status", e.target.value as Enums<"post_status">)} className={inputClass}>
                {statusChoices.map((s) => (
                  <option key={s} value={s}>
                    {postStatusLabel[s]}
                  </option>
                ))}
                {!statusChoices.includes(post.status) ? <option value={post.status}>{postStatusLabel[post.status]}</option> : null}
              </select>
              <Err>{errors.status}</Err>
              {!isEditor ? <p className="text-sm text-muted">Publica el equipo de edición: envíala a revisión cuando esté lista.</p> : null}
            </div>
            {isEditor ? (
              <div className="grid gap-2">
                <label htmlFor="post-date" className={label}>
                  Fecha de publicación
                </label>
                <input
                  id="post-date"
                  type="datetime-local"
                  value={toLocalInput(post.publishedAt)}
                  onChange={(e) => set("publishedAt", e.target.value ? new Date(e.target.value).toISOString() : "")}
                  className={inputClass}
                />
                <p className="text-sm text-muted">Vacía: se publica al guardar. Una fecha futura la programa.</p>
                <Err>{errors.publishedAt}</Err>
              </div>
            ) : null}
            <div className="grid gap-2">
              <label htmlFor="post-type" className={label}>
                Tipo
              </label>
              <select id="post-type" value={post.type} onChange={(e) => set("type", e.target.value as Enums<"post_type">)} className={inputClass}>
                {Object.entries(postTypeLabel).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <label htmlFor="post-slug" className={label}>
                Dirección
              </label>
              <div className="flex items-center gap-1 text-sm">
                <span className="text-muted">/</span>
                <input
                  id="post-slug"
                  value={post.slug}
                  onChange={(e) => {
                    setSlugFollowsTitle(false);
                    set("slug", e.target.value.toLowerCase());
                  }}
                  aria-invalid={errors.slug ? true : undefined}
                  className={`${inputClass} min-h-10 text-sm`}
                />
              </div>
              <Err>{errors.slug}</Err>
              {isPublished ? <p className="text-sm text-muted">Cambiarla rompe los enlaces que ya apunten aquí.</p> : null}
            </div>
          </Box>

          <Box title="Portada">
            {post.cover ? (
              <div className="grid gap-3">
                <div data-slot="portada" className="aspect-[3/2] w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element -- studio preview of a just-uploaded file */}
                  <img src={publicUrl("editorial", post.cover.path)} alt="" />
                </div>
                <label htmlFor="cover-alt" className={label}>
                  Texto alternativo
                </label>
                <input
                  id="cover-alt"
                  value={post.cover.alt}
                  onChange={(e) => post.cover && set("cover", { ...post.cover, alt: e.target.value })}
                  aria-invalid={errors.cover ? true : undefined}
                  className={inputClass}
                />
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={smallButton} disabled={coverBusy} onClick={() => coverRef.current?.click()}>
                    Cambiar
                  </button>
                  <button type="button" className={smallButton} onClick={() => set("cover", null)}>
                    Quitar
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className={`${smallButton} justify-self-start`} disabled={coverBusy} aria-busy={coverBusy || undefined} onClick={() => coverRef.current?.click()}>
                <ImagePlus aria-hidden size={16} strokeWidth={1.5} />
                {coverBusy ? "Subiendo…" : "Subir portada"}
              </button>
            )}
            <input ref={coverRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => void onCover(e.target.files?.[0])} />
            <Err>{errors.cover}</Err>
          </Box>

          <Box title="Colecciones">
            <div className="grid gap-2">
              {collections.map((c) => (
                <label key={c.id} className="flex min-h-8 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className={checkbox}
                    checked={post.collectionIds.includes(c.id)}
                    onChange={(e) =>
                      set("collectionIds", e.target.checked ? [...post.collectionIds, c.id] : post.collectionIds.filter((x) => x !== c.id))
                    }
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </Box>

          <Box title="Programas">
            <div className="grid grid-cols-2 gap-2">
              {software.map((s) => (
                <label key={s.id} className="flex min-h-8 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className={checkbox}
                    checked={post.softwareIds.includes(s.id)}
                    onChange={(e) =>
                      set("softwareIds", e.target.checked ? [...post.softwareIds, s.id] : post.softwareIds.filter((x) => x !== s.id))
                    }
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </Box>

          <Box title="Créditos y fuente">
            {post.credits.map((c, i) => (
              <fieldset key={i} className="m-0 grid gap-2 border border-rule p-3">
                <legend className="px-1 text-sm text-muted">Crédito {i + 1}</legend>
                {(
                  [
                    ["name", "Nombre"],
                    ["role", "Rol"],
                    ["behance", "Behance"],
                    ["portfolio", "Portafolio"],
                    ["instagram", "Instagram"],
                  ] as const
                ).map(([k, l]) => (
                  <label key={k} className="grid gap-1 text-sm">
                    <span>{l}</span>
                    <input
                      value={c[k]}
                      type={k === "name" || k === "role" ? "text" : "url"}
                      placeholder={k === "name" || k === "role" ? undefined : "https://"}
                      onChange={(e) => set("credits", post.credits.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                      className={`${inputClass} min-h-10 text-sm`}
                    />
                  </label>
                ))}
                <button type="button" className={`${smallButton} justify-self-start`} onClick={() => set("credits", post.credits.filter((_, j) => j !== i))}>
                  <Trash2 aria-hidden size={14} strokeWidth={1.5} />
                  Quitar
                </button>
              </fieldset>
            ))}
            <button
              type="button"
              className={`${smallButton} justify-self-start`}
              onClick={() => set("credits", [...post.credits, { name: "", role: "", behance: "", portfolio: "", instagram: "" }])}
            >
              <Plus aria-hidden size={14} strokeWidth={1.5} />
              Añadir crédito
            </button>
            <Err>{errors.credits}</Err>
            <label className="grid gap-1 text-sm">
              <span className={label}>Fuente (nombre)</span>
              <input value={post.sourceName} onChange={(e) => set("sourceName", e.target.value)} placeholder="Behance" className={`${inputClass} min-h-10 text-sm`} />
            </label>
            <label className="grid gap-1 text-sm">
              <span className={label}>Fuente (enlace al proyecto completo)</span>
              <input
                type="url"
                value={post.sourceUrl}
                onChange={(e) => set("sourceUrl", e.target.value)}
                placeholder="https://"
                aria-invalid={errors.sourceUrl ? true : undefined}
                className={`${inputClass} min-h-10 text-sm`}
              />
            </label>
            <Err>{errors.sourceUrl ?? errors.sourceName}</Err>
          </Box>

          <Box title="Descargas">
            {files.length ? (
              <ul role="list" className="m-0 grid list-none gap-2 p-0">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 border border-rule p-3 text-sm">
                    <span className="min-w-0 break-all">
                      <span className="font-bold">{f.fileName}</span>
                      {f.sizeBytes ? <span className="text-muted"> ({formatBytes(f.sizeBytes)})</span> : null}
                    </span>
                    <button type="button" className={smallButton} onClick={() => void removeAttachment(f.id)} aria-label={`Quitar ${f.fileName}`}>
                      <Trash2 aria-hidden size={14} strokeWidth={1.5} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Archivos que el lector puede descargar: plantillas, pinceles, mockups.</p>
            )}
            <label className="grid gap-1 text-sm">
              <span>Descripción del próximo archivo (opcional)</span>
              <input value={fileDesc} onChange={(e) => setFileDesc(e.target.value)} className={`${inputClass} min-h-10 text-sm`} />
            </label>
            <button type="button" className={`${smallButton} justify-self-start`} disabled={fileBusy} aria-busy={fileBusy || undefined} onClick={() => attachRef.current?.click()}>
              <Upload aria-hidden size={14} strokeWidth={1.5} />
              {fileBusy ? "Subiendo…" : "Subir archivo"}
            </button>
            <input ref={attachRef} type="file" hidden onChange={(e) => void onAttach(e.target.files?.[0])} />
          </Box>

          {isEditor ? (
            <Box title="Curaduría">
              <label className="flex min-h-8 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" className={checkbox} checked={post.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
                Destacar en la portada
              </label>
              {post.isFeatured ? (
                <label className="grid gap-1 text-sm">
                  <span>Orden entre destacados (1 = el principal)</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={post.featuredRank ?? ""}
                    onChange={(e) => set("featuredRank", e.target.value ? Number(e.target.value) : null)}
                    className={`${inputClass} min-h-10 text-sm`}
                  />
                </label>
              ) : null}
              <label className="grid gap-1 text-sm">
                <span>Patrocinio</span>
                <select value={post.sponsorId ?? ""} onChange={(e) => set("sponsorId", e.target.value || null)} className={`${inputClass} min-h-10 text-sm`}>
                  <option value="">Sin patrocinio</option>
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-sm text-muted">Una publicación patrocinada siempre muestra «Patrocinado» y el nombre de la marca.</p>
            </Box>
          ) : null}

          <Box title="Buscadores">
            <label className="grid gap-1 text-sm">
              <span className="flex justify-between">
                Título SEO <Counter value={post.seoTitle} max={70} />
              </span>
              <input value={post.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} placeholder={post.title} className={`${inputClass} min-h-10 text-sm`} />
            </label>
            <Err>{errors.seoTitle}</Err>
            <label className="grid gap-1 text-sm">
              <span className="flex justify-between">
                Descripción SEO <Counter value={post.seoDescription} max={170} />
              </span>
              <textarea rows={3} value={post.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} className={`${inputClass} py-2 text-sm`} />
            </label>
            <Err>{errors.seoDescription}</Err>
            <label className="grid gap-1 text-sm">
              <span>Enlace canónico (si se publicó antes en otro sitio)</span>
              <input type="url" value={post.canonicalUrl} onChange={(e) => set("canonicalUrl", e.target.value)} className={`${inputClass} min-h-10 text-sm`} />
            </label>
            <Err>{errors.canonicalUrl}</Err>
            <label className="flex min-h-8 cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" className={checkbox} checked={post.noindex} onChange={(e) => set("noindex", e.target.checked)} />
              Ocultar a los buscadores
            </label>
          </Box>

          <Box title="Borrar">
            <p className="text-sm text-muted">
              {isEditor ? "Borra la publicación y sus datos. No se puede deshacer." : "Solo puedes borrar tus borradores."}
            </p>
            <form
              action={deletePost.bind(null, post.id)}
              onSubmit={(e) => {
                if (!window.confirm("¿Borrar esta publicación? No se puede deshacer.")) e.preventDefault();
              }}
            >
              <button type="submit" className={`${buttonClass("quiet", "sm")} border-error text-error`}>
                <Trash2 aria-hidden size={14} strokeWidth={1.5} />
                Borrar publicación
              </button>
            </form>
          </Box>
        </aside>
      </div>
    </div>
  );
}
