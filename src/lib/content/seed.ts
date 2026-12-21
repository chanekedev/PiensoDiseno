import type { CollectionRef } from "./types";

/*
 * The collections and tools seeded by supabase/migrations/0001_init.sql, in the
 * same order. Used as the fallback for the navigation before the database is
 * reachable, and as fixtures in /componentes. The database stays the source of truth.
 */
export const seedCollections: CollectionRef[] = [
  { slug: "branding", name: "Branding" },
  { slug: "logos", name: "Logos" },
  { slug: "tipografia", name: "Tipografía" },
  { slug: "packaging", name: "Packaging" },
  { slug: "diseno-editorial", name: "Diseño editorial" },
  { slug: "diseno-grafico", name: "Diseño gráfico" },
  { slug: "ilustracion", name: "Ilustración" },
  { slug: "ia-diseno-generativo", name: "IA y diseño generativo" },
  { slug: "3d", name: "3D" },
  { slug: "motion", name: "Motion" },
  { slug: "fotografia", name: "Fotografía" },
  { slug: "ui-ux", name: "UI/UX" },
  { slug: "diseno-web", name: "Diseño web" },
  { slug: "arte", name: "Arte" },
  { slug: "arquitectura", name: "Arquitectura" },
  { slug: "tutoriales", name: "Tutoriales" },
  { slug: "tendencias", name: "Tendencias" },
];

export const seedSoftware: { slug: string; name: string }[] = [
  { slug: "illustrator", name: "Illustrator" },
  { slug: "photoshop", name: "Photoshop" },
  { slug: "figma", name: "Figma" },
  { slug: "midjourney", name: "Midjourney" },
  { slug: "comfyui", name: "ComfyUI" },
  { slug: "blender", name: "Blender" },
];
