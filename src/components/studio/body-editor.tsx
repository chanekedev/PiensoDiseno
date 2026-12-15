"use client";

import { mergeAttributes, Node } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Sparkles,
  Undo2,
  Video,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import type { BlockDoc } from "@/lib/content/types";
import { uploadPostImage } from "@/lib/studio/upload";

/*
 * The post body editor. Output is Tiptap JSON (posts.body), rendered for
 * readers by src/components/reader/blocks.tsx; keep both in step.
 * Custom blocks:
 *  - image: + path (Storage), caption, credit, blur; alt is required to publish
 *  - prompt: an AI prompt the reader can copy, with the tool it was used in
 *  - embed: a YouTube or Vimeo link, shown as a player on the site
 */

const PostImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      path: { default: null },
      caption: { default: null },
      credit: { default: null },
      blur: { default: null, rendered: false },
    };
  },
}).configure({ inline: false, allowBase64: false });

const Prompt = Node.create({
  name: "prompt",
  group: "block",
  content: "text*",
  marks: "",
  code: true,
  defining: true,
  addAttributes() {
    return { tool: { default: null } };
  },
  parseHTML() {
    return [{ tag: "pre[data-prompt]", preserveWhitespace: "full" }];
  },
  renderHTML({ HTMLAttributes, node }) {
    return [
      "pre",
      mergeAttributes(HTMLAttributes, { "data-prompt": "", "data-tool": node.attrs.tool ? `Prompt para ${node.attrs.tool}` : "Prompt" }),
      ["code", 0],
    ];
  },
});

const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { url: { default: null }, title: { default: null } };
  },
  parseHTML() {
    return [{ tag: "div[data-embed]", getAttrs: (el) => ({ url: (el as HTMLElement).dataset.url ?? null }) }];
  },
  renderHTML({ HTMLAttributes, node }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-embed": "", "data-url": node.attrs.url }), `Vídeo: ${node.attrs.url ?? ""}`];
  },
});

const tool =
  "inline-grid size-10 place-items-center rounded-[4px] border-0 bg-transparent text-ink cursor-pointer " +
  "transition-[background-color] duration-(--dur-micro) is-hover:bg-paper-2 is-active:bg-paper-3 " +
  "aria-pressed:bg-ink aria-pressed:text-paper is-focus:outline-2 is-focus:outline-offset-1 is-focus:outline-focus " +
  "is-disabled:cursor-not-allowed is-disabled:opacity-40";

function ToolButton({
  label,
  onClick,
  active,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={tool}
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const icon = { "aria-hidden": true, size: 18, strokeWidth: 1.5 } as const;

const panelInput =
  "min-h-10 w-full border border-ink/35 bg-paper px-3 text-sm is-hover:border-ink is-focus:outline-2 is-focus:outline-offset-1 is-focus:outline-focus";

/** Attribute panel for the selected image or prompt. */
function SelectionPanel({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      image: e.isActive("image") ? (e.getAttributes("image") as Record<string, string | null>) : null,
      prompt: e.isActive("prompt") ? (e.getAttributes("prompt") as Record<string, string | null>) : null,
    }),
  });

  if (state.image) {
    const a = state.image;
    const set = (k: string, v: string) => editor.chain().updateAttributes("image", { [k]: v || null }).run();
    return (
      <div className="grid gap-3 border-t border-rule bg-paper-2 p-4 min-[60rem]:grid-cols-3">
        <label className="grid gap-1 text-sm">
          <span className="font-bold">Texto alternativo (obligatorio)</span>
          <input className={panelInput} value={a.alt ?? ""} onChange={(e) => set("alt", e.target.value)} aria-invalid={!a.alt || undefined} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-bold">Pie de foto</span>
          <input className={panelInput} value={a.caption ?? ""} onChange={(e) => set("caption", e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-bold">Crédito</span>
          <input className={panelInput} value={a.credit ?? ""} onChange={(e) => set("credit", e.target.value)} placeholder="Foto: Nombre Apellido" />
        </label>
      </div>
    );
  }
  if (state.prompt) {
    return (
      <div className="grid gap-3 border-t border-rule bg-paper-2 p-4">
        <label className="grid max-w-md gap-1 text-sm">
          <span className="font-bold">Herramienta del prompt</span>
          <input
            className={panelInput}
            value={state.prompt.tool ?? ""}
            onChange={(e) => editor.chain().updateAttributes("prompt", { tool: e.target.value || null }).run()}
            placeholder="Midjourney, ComfyUI, Firefly…"
          />
        </label>
      </div>
    );
  }
  return null;
}

export function BodyEditor({
  postId,
  initial,
  onChange,
  invalid,
}: {
  postId: string;
  initial: BlockDoc;
  onChange: (doc: BlockDoc) => void;
  invalid?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, protocols: ["https", "http", "mailto"] },
      }),
      PostImage,
      Prompt,
      Embed,
      Placeholder.configure({ placeholder: "Empieza a escribir, o sube imágenes con el botón de la barra." }),
    ],
    content: initial,
    editorProps: {
      attributes: {
        class: "pd-prose",
        "aria-label": "Contenido de la publicación",
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    // Node attrs are null-prototype objects, which React cannot send to a Server
    // Action (they arrive as opaque references). A JSON round-trip makes them plain.
    onUpdate: ({ editor: e }) => onChange(JSON.parse(JSON.stringify(e.getJSON())) as BlockDoc),
  });

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            code: e.isActive("codeBlock"),
            prompt: e.isActive("prompt"),
            link: e.isActive("link"),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });

  async function onFiles(files: FileList | null) {
    if (!editor || !files?.length) return;
    setMessage(null);
    for (const file of Array.from(files)) {
      setUploading((n) => n + 1);
      try {
        const img = await uploadPostImage(postId, file);
        editor
          .chain()
          .focus()
          .insertContent({ type: "image", attrs: { src: img.src, path: img.path, width: img.width, height: img.height, blur: img.blur, alt: "" } })
          .run();
        setMessage("Imagen subida. Escribe su texto alternativo en el panel de abajo.");
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "No se pudo subir la imagen.");
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  function setLink() {
    if (!editor) return;
    const prev = (editor.getAttributes("link").href as string | undefined) ?? "";
    const url = window.prompt("Enlace (deja vacío para quitarlo)", prev);
    if (url === null) return;
    if (!url.trim()) editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  function addEmbed() {
    if (!editor) return;
    const url = window.prompt("Enlace de YouTube o Vimeo");
    if (!url?.trim()) return;
    editor.chain().focus().insertContent({ type: "embed", attrs: { url: url.trim() } }).run();
  }

  return (
    <div className={`border ${invalid ? "border-error" : "border-ink/35"} bg-paper`}>
      <div role="toolbar" aria-label="Formato" className="sticky top-[7.5rem] z-(--z-raised) flex flex-wrap items-center gap-1 border-b border-rule bg-paper p-2">
        {editor && s ? (
          <>
            <ToolButton label="Título de sección" active={s.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
              <Heading2 {...icon} />
            </ToolButton>
            <ToolButton label="Subtítulo" active={s.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
              <Heading3 {...icon} />
            </ToolButton>
            <span aria-hidden className="mx-1 h-6 w-px bg-rule" />
            <ToolButton label="Negrita" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
              <Bold {...icon} />
            </ToolButton>
            <ToolButton label="Cursiva" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
              <Italic {...icon} />
            </ToolButton>
            <ToolButton label="Enlace" active={s.link} onClick={setLink}>
              <Link2 {...icon} />
            </ToolButton>
            <span aria-hidden className="mx-1 h-6 w-px bg-rule" />
            <ToolButton label="Lista" active={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
              <List {...icon} />
            </ToolButton>
            <ToolButton label="Lista numerada" active={s.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
              <ListOrdered {...icon} />
            </ToolButton>
            <ToolButton label="Cita" active={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
              <Quote {...icon} />
            </ToolButton>
            <ToolButton label="Separador" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
              <Minus {...icon} />
            </ToolButton>
            <span aria-hidden className="mx-1 h-6 w-px bg-rule" />
            <ToolButton label="Subir imágenes" disabled={uploading > 0} onClick={() => fileRef.current?.click()}>
              <ImagePlus {...icon} />
            </ToolButton>
            <ToolButton
              label="Bloque de prompt"
              active={s.prompt}
              onClick={() => (s.prompt ? editor.chain().focus().setParagraph().run() : editor.chain().focus().setNode("prompt").run())}
            >
              <Sparkles {...icon} />
            </ToolButton>
            <ToolButton label="Código" active={s.code} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
              <Code2 {...icon} />
            </ToolButton>
            <ToolButton label="Vídeo de YouTube o Vimeo" onClick={addEmbed}>
              <Video {...icon} />
            </ToolButton>
            <span aria-hidden className="mx-1 h-6 w-px bg-rule" />
            <ToolButton label="Deshacer" disabled={!s.canUndo} onClick={() => editor.chain().focus().undo().run()}>
              <Undo2 {...icon} />
            </ToolButton>
            <ToolButton label="Rehacer" disabled={!s.canRedo} onClick={() => editor.chain().focus().redo().run()}>
              <Redo2 {...icon} />
            </ToolButton>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              multiple
              hidden
              onChange={(e) => {
                void onFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </>
        ) : (
          <span className="min-h-10" />
        )}
      </div>
      {uploading > 0 || message ? (
        <p role="status" className="border-b border-rule px-4 py-2 text-sm text-ink-2">
          {uploading > 0 ? `Subiendo ${uploading} ${uploading === 1 ? "imagen" : "imágenes"}…` : message}
        </p>
      ) : null}
      <EditorContent editor={editor} className="min-h-[50vh] px-5 py-6 min-[60rem]:px-10" />
      {editor ? <SelectionPanel editor={editor} /> : null}
    </div>
  );
}
