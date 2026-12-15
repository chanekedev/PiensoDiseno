"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Copies a prompt to the clipboard and says so, in words, for two seconds. */
export function CopyButton({ text, label = "Copiar prompt" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("error");
    }
    window.setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={
        "relative inline-flex min-h-10 items-center gap-2 rounded-pill border border-paper/40 bg-transparent px-4 text-sm font-bold text-paper " +
        "transition-[background-color,border-color] duration-(--dur-short) ease-out " +
        "is-hover:border-paper is-hover:bg-paper/10 is-active:bg-paper/20 " +
        "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-paper"
      }
    >
      {state === "done" ? <Check aria-hidden size={16} strokeWidth={1.5} /> : <Copy aria-hidden size={16} strokeWidth={1.5} />}
      <span aria-live="polite">{state === "done" ? "Copiado" : state === "error" ? "No se pudo copiar" : label}</span>
    </button>
  );
}
