"use client";

import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { formatBytes } from "@/lib/content/format";
import type { CollectionRef, SoftwareRef } from "@/lib/content/types";
import {
  SUBMISSION_FILE_TYPES,
  SUBMISSION_LIMITS,
  validateSubmission,
  type SubmissionCredit,
  type SubmissionErrors,
  type SubmissionInput,
} from "@/lib/submissions";
import { prepareImage, SUBMISSION_IMAGE } from "@/lib/images/prepare";
import { getBrowserClient } from "@/lib/supabase/browser";

import { finishSubmission, startSubmission } from "./actions";

type Picked = { key: string; file: File; alt: string; preview: string | null };

type Phase =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "uploading"; done: number; total: number }
  | { kind: "done" };

const checkboxClass =
  "size-5 shrink-0 cursor-pointer accent-ink is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

const smallButton =
  "relative inline-flex min-h-10 items-center gap-2 rounded-pill border border-rule bg-paper px-4 text-sm text-ink " +
  "transition-[background-color,border-color] duration-(--dur-short) ease-out cursor-pointer " +
  "is-hover:border-ink is-hover:bg-paper-2 is-active:bg-paper-3 is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus " +
  "is-disabled:cursor-not-allowed is-disabled:opacity-55";

function ErrorText({ id, children }: { id: string; children?: string }) {
  return children ? (
    <p id={id} className="text-sm text-error">
      {children}
    </p>
  ) : null;
}

export function SubmissionForm({ collections, software }: { collections: CollectionRef[]; software: SoftwareRef[] }) {
  const uid = useId();
  const startedAt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const [credits, setCredits] = useState<SubmissionCredit[]>([{ name: "", role: "", url: "" }]);
  const [files, setFiles] = useState<Picked[]>([]);
  const [errors, setErrors] = useState<SubmissionErrors>({});
  const [altErrors, setAltErrors] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // Free preview URLs when files go away.
  useEffect(() => () => files.forEach((f) => f.preview && URL.revokeObjectURL(f.preview)), [files]);

  const busy = phase.kind === "saving" || phase.kind === "uploading";

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []).map((file) => ({
      key: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      alt: "",
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    }));
    setFiles((prev) => [...prev, ...picked].slice(0, SUBMISSION_LIMITS.maxFiles));
    e.target.value = "";
  }

  function collect(form: HTMLFormElement): SubmissionInput {
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? "");
    return {
      contactName: s("contactName"),
      contactEmail: s("contactEmail"),
      studioName: s("studioName"),
      title: s("title"),
      projectUrl: s("projectUrl"),
      summary: s("summary"),
      collections: fd.getAll("collections").map(String),
      software: fd.getAll("software").map(String),
      credits: credits.filter((c) => c.name.trim() || c.role.trim() || c.url.trim()),
      files: files.map((f) => ({ name: f.file.name, type: f.file.type, size: f.file.size })),
      rightsConfirmed: fd.get("rightsConfirmed") === "on",
      website: s("website"),
      startedAt: startedAt.current,
    };
  }

  function focusFirstError(errs: SubmissionErrors, alts: Record<string, boolean>) {
    const first = Object.keys(errs).find((k) => k !== "form");
    const target = first
      ? formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)
      : formRef.current?.querySelector<HTMLElement>(`[data-alt="${Object.keys(alts)[0]}"]`);
    target?.focus();
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const input = collect(e.currentTarget);
    const errs = validateSubmission(input);
    const alts = Object.fromEntries(files.filter((f) => !f.alt.trim()).map((f) => [f.key, true]));
    setErrors(errs);
    setAltErrors(alts);
    if (Object.keys(errs).length || Object.keys(alts).length) {
      focusFirstError(errs, alts);
      return;
    }

    setPhase({ kind: "saving" });
    // Large photos are shrunk here so the upload is quicker on a phone connection.
    const prepared = await Promise.all(files.map((f) => prepareImage(f.file, SUBMISSION_IMAGE)));
    input.files = prepared.map((file) => ({ name: file.name, type: file.type, size: file.size }));
    const started = await startSubmission(input).catch(() => null);
    if (!started || !started.ok) {
      setErrors(started?.ok === false ? started.errors : { form: "No pudimos guardar el envío. Inténtalo otra vez en unos minutos." });
      setPhase({ kind: "idle" });
      if (started?.ok === false) focusFirstError(started.errors, {});
      return;
    }

    const storage = getBrowserClient().storage.from("submissions");
    let done = 0;
    setPhase({ kind: "uploading", done, total: files.length });
    const results = await Promise.all(
      files.map(async (f, i) => {
        const target = started.uploads[i]!;
        const file = prepared[i]!;
        const { error } = await storage.uploadToSignedUrl(target.path, target.token, file, { contentType: file.type });
        done += 1;
        setPhase({ kind: "uploading", done, total: files.length });
        return { ok: !error, path: target.path, alt: f.alt };
      }),
    );

    const finished = await finishSubmission({
      id: started.id,
      ticket: started.ticket,
      files: results.map(({ path, alt }) => ({ path, alt })),
    }).catch(() => ({ ok: false as const, error: "No pudimos terminar el envío. Inténtalo otra vez." }));

    if (!finished.ok) {
      setErrors({ form: finished.error });
      setPhase({ kind: "idle" });
      return;
    }
    setPhase({ kind: "done" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (phase.kind === "done") {
    return (
      <div role="status" className="grid max-w-[44rem] gap-4 border-l-2 border-success py-2 pl-6">
        <h2 className="text-2xl">Recibido. Gracias por enviarnos tu trabajo.</h2>
        <p className="text-lg text-ink-2">
          El equipo editorial lo revisará y te escribirá al correo que nos diste si lo publicamos.
        </p>
      </div>
    );
  }

  const describe = (field: keyof SubmissionInput) => (errors[field] ? `${uid}-${field}-error` : undefined);

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="grid gap-16" aria-describedby={errors.form ? `${uid}-form-error` : undefined}>
      {/* Honeypot: hidden from people and assistive tech, tempting to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${uid}-website`}>Deja este campo vacío</label>
        <input id={`${uid}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <fieldset className="m-0 grid gap-6 border-0 p-0">
        <legend className="mb-6 text-2xl font-bold">Sobre ti</legend>
        <div className="grid gap-6 min-[60rem]:grid-cols-[repeat(2,minmax(0,1fr))]">
          <Field id={`${uid}-name`} name="contactName" label="Tu nombre" autoComplete="name" required error={errors.contactName} data-field="contactName" />
          <Field
            id={`${uid}-email`}
            name="contactEmail"
            type="email"
            label="Tu correo"
            autoComplete="email"
            required
            hint="Solo para escribirte sobre este envío. No lo publicamos."
            error={errors.contactEmail}
            data-field="contactEmail"
          />
        </div>
        <Field id={`${uid}-studio`} name="studioName" label="Estudio o agencia (opcional)" autoComplete="organization" error={errors.studioName} data-field="studioName" />
      </fieldset>

      <fieldset className="m-0 grid gap-6 border-0 p-0">
        <legend className="mb-6 text-2xl font-bold">El proyecto</legend>
        <Field id={`${uid}-title`} name="title" label="Título del proyecto" required error={errors.title} data-field="title" />
        <Field
          id={`${uid}-url`}
          name="projectUrl"
          type="url"
          inputMode="url"
          label="Enlace al proyecto"
          hint="Behance, tu portafolio o la web del cliente."
          placeholder="https://"
          required
          error={errors.projectUrl}
          data-field="projectUrl"
        />
        <div className="grid gap-2">
          <label htmlFor={`${uid}-summary`} className="text-sm font-bold">
            Cuéntanos el proyecto
          </label>
          <p id={`${uid}-summary-hint`} className="text-sm text-muted">
            El encargo, la idea y cómo lo resolviste. Escribe como se lo contarías a otra persona del oficio.
          </p>
          <textarea
            id={`${uid}-summary`}
            name="summary"
            rows={7}
            required
            data-field="summary"
            aria-invalid={errors.summary ? true : undefined}
            aria-describedby={[`${uid}-summary-hint`, describe("summary")].filter(Boolean).join(" ")}
            className={`${inputClass} py-3 leading-relaxed`}
          />
          <ErrorText id={`${uid}-summary-error`}>{errors.summary}</ErrorText>
        </div>

        <fieldset className="m-0 grid gap-3 border-0 p-0" aria-describedby={describe("collections")}>
          <legend className="mb-3 text-sm font-bold">Colecciones (hasta {SUBMISSION_LIMITS.maxCollections})</legend>
          <div className="grid gap-x-6 gap-y-3 min-[40rem]:grid-cols-[repeat(2,minmax(0,1fr))] min-[75rem]:grid-cols-[repeat(4,minmax(0,1fr))]">
            {collections.map((c, i) => (
              <label key={c.slug} className="flex min-h-8 cursor-pointer items-center gap-3">
                <input type="checkbox" name="collections" value={c.slug} className={checkboxClass} data-field={i === 0 ? "collections" : undefined} />
                {c.name}
              </label>
            ))}
          </div>
          <ErrorText id={`${uid}-collections-error`}>{errors.collections}</ErrorText>
        </fieldset>

        {software.length ? (
          <fieldset className="m-0 grid gap-3 border-0 p-0">
            <legend className="mb-3 text-sm font-bold">Programas que usaste (opcional)</legend>
            <div className="grid gap-x-6 gap-y-3 min-[40rem]:grid-cols-[repeat(3,minmax(0,1fr))] min-[75rem]:grid-cols-[repeat(6,minmax(0,1fr))]">
              {software.map((s) => (
                <label key={s.slug} className="flex min-h-8 cursor-pointer items-center gap-3">
                  <input type="checkbox" name="software" value={s.slug} className={checkboxClass} />
                  {s.name}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </fieldset>

      <fieldset className="m-0 grid gap-6 border-0 p-0" aria-describedby={describe("credits")}>
        <legend className="mb-2 text-2xl font-bold">Créditos</legend>
        <p className="-mt-2 text-muted">Quién hizo qué. Los publicamos con el proyecto.</p>
        <ul role="list" className="m-0 grid list-none gap-6 p-0">
          {credits.map((c, i) => (
            <li key={i} className="grid items-end gap-3 min-[60rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto]">
              {(["name", "role", "url"] as const).map((k) => (
                <div key={k} className="grid gap-2">
                  <label htmlFor={`${uid}-credit-${i}-${k}`} className="text-sm font-bold">
                    {k === "name" ? "Nombre" : k === "role" ? "Rol" : "Enlace (opcional)"}
                  </label>
                  <input
                    id={`${uid}-credit-${i}-${k}`}
                    value={c[k]}
                    type={k === "url" ? "url" : "text"}
                    placeholder={k === "role" ? "Dirección de arte" : k === "url" ? "https://" : undefined}
                    data-field={i === 0 && k === "name" ? "credits" : undefined}
                    onChange={(e) => setCredits((prev) => prev.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                    className={inputClass}
                  />
                </div>
              ))}
              <button
                type="button"
                className={`${smallButton} justify-self-start`}
                disabled={credits.length === 1}
                onClick={() => setCredits((prev) => prev.filter((_, j) => j !== i))}
                aria-label={`Quitar el crédito ${i + 1}`}
              >
                <Trash2 aria-hidden size={16} strokeWidth={1.5} />
                Quitar
              </button>
            </li>
          ))}
        </ul>
        <ErrorText id={`${uid}-credits-error`}>{errors.credits}</ErrorText>
        <button
          type="button"
          className={`${smallButton} justify-self-start`}
          disabled={credits.length >= SUBMISSION_LIMITS.maxCredits}
          onClick={() => setCredits((prev) => [...prev, { name: "", role: "", url: "" }])}
        >
          <Plus aria-hidden size={16} strokeWidth={1.5} />
          Añadir otro crédito
        </button>
      </fieldset>

      <fieldset className="m-0 grid gap-6 border-0 p-0" aria-describedby={describe("files")}>
        <legend className="mb-2 text-2xl font-bold">Imágenes</legend>
        <p className="-mt-2 text-muted">
          Hasta {SUBMISSION_LIMITS.maxFiles} archivos de 20 MB: JPG, PNG, WebP, AVIF, GIF, PDF o MP4. Usa las imágenes
          a la mayor resolución que tengas.
        </p>
        <div>
          <label
            htmlFor={`${uid}-files`}
            className={`${smallButton} min-h-12 px-5 text-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus`}
          >
            <ImagePlus aria-hidden size={20} strokeWidth={1.5} />
            Elegir archivos
            <input
              id={`${uid}-files`}
              type="file"
              multiple
              accept={SUBMISSION_FILE_TYPES.join(",")}
              onChange={onPick}
              data-field="files"
              disabled={files.length >= SUBMISSION_LIMITS.maxFiles}
              className="visually-hidden"
            />
          </label>
        </div>
        <ErrorText id={`${uid}-files-error`}>{errors.files}</ErrorText>

        {files.length ? (
          <ol role="list" className="m-0 grid list-none gap-6 p-0">
            {files.map((f, i) => (
              <li key={f.key} className="grid gap-4 border-t border-rule pt-6 min-[40rem]:grid-cols-[9rem_minmax(0,1fr)]">
                <div data-slot="archivo" className="aspect-square w-36">
                  {f.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not served imagery
                    <img src={f.preview} alt="" />
                  ) : (
                    <span className="grid size-full place-items-center p-2 text-center text-sm text-muted">{f.file.type.split("/")[1]?.toUpperCase()}</span>
                  )}
                </div>
                <div className="grid content-start gap-3">
                  <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
                    <span className="font-bold break-all">{f.file.name}</span>
                    <span className="text-muted">{formatBytes(f.file.size)}</span>
                  </p>
                  <div className="grid gap-2">
                    <label htmlFor={`${uid}-alt-${f.key}`} className="text-sm font-bold">
                      Describe la imagen {i + 1}
                    </label>
                    <input
                      id={`${uid}-alt-${f.key}`}
                      data-alt={f.key}
                      value={f.alt}
                      maxLength={500}
                      placeholder="Ej.: Cajas del packaging apiladas sobre fondo verde"
                      aria-invalid={altErrors[f.key] ? true : undefined}
                      aria-describedby={altErrors[f.key] ? `${uid}-alt-${f.key}-error` : `${uid}-alt-${f.key}-hint`}
                      onChange={(e) => {
                        const alt = e.target.value;
                        setFiles((prev) => prev.map((x) => (x.key === f.key ? { ...x, alt } : x)));
                        if (alt.trim()) setAltErrors((prev) => ({ ...prev, [f.key]: false }));
                      }}
                      className={inputClass}
                    />
                    {altErrors[f.key] ? (
                      <p id={`${uid}-alt-${f.key}-error`} className="text-sm text-error">
                        Describe lo que se ve: lo leen quienes no pueden ver la imagen.
                      </p>
                    ) : (
                      <p id={`${uid}-alt-${f.key}-hint`} className="text-sm text-muted">
                        Lo que se ve, en una frase. Lo leen los lectores de pantalla.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`${smallButton} justify-self-start`}
                    onClick={() => setFiles((prev) => prev.filter((x) => x.key !== f.key))}
                  >
                    <Trash2 aria-hidden size={16} strokeWidth={1.5} />
                    Quitar archivo
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </fieldset>

      <div className="grid gap-6 border-t border-ink pt-10">
        <div className="grid gap-2">
          <label className="flex cursor-pointer items-start gap-3 text-md">
            <input
              type="checkbox"
              name="rightsConfirmed"
              data-field="rightsConfirmed"
              className={`${checkboxClass} mt-0.5`}
              aria-invalid={errors.rightsConfirmed ? true : undefined}
              aria-describedby={describe("rightsConfirmed")}
            />
            <span>
              Confirmo que hice este proyecto o que tengo permiso para compartirlo, y que Pienso Diseño puede publicarlo
              con los créditos indicados.
            </span>
          </label>
          <ErrorText id={`${uid}-rightsConfirmed-error`}>{errors.rightsConfirmed}</ErrorText>
        </div>

        {errors.form ? (
          <p id={`${uid}-form-error`} role="alert" className="text-md text-error">
            {errors.form}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" loading={busy} disabled={busy}>
            {phase.kind === "saving" ? "Guardando" : phase.kind === "uploading" ? "Subiendo archivos" : "Enviar proyecto"}
          </Button>
          {phase.kind === "uploading" ? (
            <p role="status" className="num text-sm text-ink-2">
              {phase.done} de {phase.total} archivos subidos
            </p>
          ) : null}
        </div>
      </div>
    </form>
  );
}
