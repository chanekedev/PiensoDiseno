/*
 * "Publica tu proyecto": shared shape and validation, used by the form in the
 * browser (instant feedback) and again by the server actions (the real check).
 * Limits mirror the submissions table in 0001_init.sql.
 */

export const SUBMISSION_LIMITS = {
  maxFiles: 12,
  maxFileBytes: 20 * 1024 * 1024,
  maxCollections: 3,
  maxCredits: 12,
  minSecondsOnForm: 4,
  /** Per connection, so one sender cannot flood the inbox or fill storage. */
  perClientPerHour: 3,
  perClientPerDay: 8,
  /** Across everyone: a backstop if a sender hides behind many addresses. */
  allPerHour: 40,
} as const;

export const SUBMISSION_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "application/pdf",
  "video/mp4",
] as const;

export type SubmissionCredit = { name: string; role: string; url: string };

export type SubmissionFileMeta = { name: string; type: string; size: number };

export type SubmissionInput = {
  contactName: string;
  contactEmail: string;
  studioName: string;
  title: string;
  projectUrl: string;
  summary: string;
  collections: string[];
  software: string[];
  credits: SubmissionCredit[];
  files: SubmissionFileMeta[];
  rightsConfirmed: boolean;
  /** Honeypot: people leave it empty. */
  website: string;
  /** When the form was rendered (ms since epoch). Bots submit instantly. */
  startedAt: number;
};

export type SubmissionErrors = Partial<Record<keyof SubmissionInput | "form", string>>;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function isHttpUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Returns field errors in Spanish; an empty object means the input is valid. */
export function validateSubmission(input: SubmissionInput): SubmissionErrors {
  const e: SubmissionErrors = {};
  const len = (s: string) => s.trim().length;

  if (!len(input.contactName)) e.contactName = "Escribe tu nombre.";
  else if (len(input.contactName) > 120) e.contactName = "Usa 120 caracteres como máximo.";

  if (!EMAIL.test(input.contactEmail.trim())) e.contactEmail = "Revisa el correo: falta la @ o el dominio.";

  if (len(input.studioName) > 120) e.studioName = "Usa 120 caracteres como máximo.";

  if (!len(input.title)) e.title = "Dale un título al proyecto.";
  else if (len(input.title) > 200) e.title = "Usa 200 caracteres como máximo.";

  if (!isHttpUrl(input.projectUrl.trim())) e.projectUrl = "Pega el enlace completo, empezando por https://";

  if (len(input.summary) < 40) e.summary = "Cuéntanos un poco más: al menos un par de frases.";
  else if (len(input.summary) > 4000) e.summary = "Usa 4000 caracteres como máximo.";

  if (input.collections.length > SUBMISSION_LIMITS.maxCollections)
    e.collections = `Elige hasta ${SUBMISSION_LIMITS.maxCollections} colecciones.`;

  if (input.credits.length > SUBMISSION_LIMITS.maxCredits) e.credits = "Son demasiados créditos para un envío.";
  else if (input.credits.some((c) => !c.name.trim()))
    e.credits = "Cada crédito necesita un nombre, o quita la fila vacía.";
  else if (input.credits.some((c) => c.url.trim() && !isHttpUrl(c.url.trim())))
    e.credits = "Los enlaces de los créditos deben empezar por https://";

  if (input.files.length === 0) e.files = "Sube al menos una imagen del proyecto.";
  else if (input.files.length > SUBMISSION_LIMITS.maxFiles) e.files = `Sube ${SUBMISSION_LIMITS.maxFiles} archivos como máximo.`;
  else if (input.files.some((f) => !(SUBMISSION_FILE_TYPES as readonly string[]).includes(f.type)))
    e.files = "Solo aceptamos JPG, PNG, WebP, AVIF, GIF, PDF o MP4.";
  else if (input.files.some((f) => f.size > SUBMISSION_LIMITS.maxFileBytes)) e.files = "Cada archivo puede pesar 20 MB como máximo.";

  if (!input.rightsConfirmed) e.rightsConfirmed = "Necesitamos que lo confirmes para poder publicarlo.";

  return e;
}
