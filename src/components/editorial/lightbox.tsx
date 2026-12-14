"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

import type { LightboxItem } from "@/lib/content/types";
import { useLightbox } from "@/stores/lightbox";

/*
 * Full-screen viewer for a post's gallery. A native <dialog> opened with
 * showModal(): the browser traps focus, makes the page inert and closes on Esc.
 * Keys: ← → step, Inicio/Fin jump to the ends. Touch: swipe sideways.
 * Ink ground so the work reads at its true colours; neighbours preload.
 * Mount <Lightbox /> once per page that has galleries.
 */

const control =
  "relative grid size-12 place-items-center rounded-pill border border-paper/40 bg-transparent text-paper " +
  "transition-[background-color,border-color,opacity] duration-(--dur-short) ease-out " +
  "is-hover:border-paper is-hover:bg-paper/10 is-active:bg-paper/20 " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-paper " +
  "is-disabled:cursor-not-allowed is-disabled:opacity-30";

export function Lightbox() {
  const { items, index, isOpen, close, next, prev, go, returnFocus } = useLightbox();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      nextRef.current?.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const item: LightboxItem | undefined = items[index];
  const atStart = index === 0;
  const atEnd = index === items.length - 1;

  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else return;
    e.preventDefault();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Galería de imágenes"
      onKeyDown={onKeyDown}
      onClose={() => {
        close();
        returnFocus?.focus();
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start === null || end === undefined) return;
        const dx = end - start;
        if (Math.abs(dx) > 48) {
          if (dx < 0) next();
          else prev();
        }
      }}
      className={
        "lightbox m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-ink p-0 text-paper " +
        "backdrop:bg-ink/90"
      }
    >
      {item ? (
        <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_auto] gap-4 p-4 min-[60rem]:p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="num text-sm" aria-live="polite">
              {index + 1} / {items.length}
            </p>
            <form method="dialog">
              <button type="submit" className={control} aria-label="Cerrar galería">
                <X aria-hidden size={24} strokeWidth={1.5} />
              </button>
            </form>
          </div>

          <figure className="relative m-0 grid min-h-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4">
            <button type="button" className={control} onClick={prev} disabled={atStart} aria-label="Imagen anterior">
              <ChevronLeft aria-hidden size={24} strokeWidth={1.5} />
            </button>
            <div className="lightbox-stage keep-motion relative h-full min-h-0" key={item.src}>
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="100vw"
                quality={90}
                className="object-contain"
              />
            </div>
            <button
              ref={nextRef}
              type="button"
              className={control}
              onClick={next}
              disabled={atEnd}
              aria-label="Imagen siguiente"
            >
              <ChevronRight aria-hidden size={24} strokeWidth={1.5} />
            </button>
          </figure>

          {item.caption || item.credit ? (
            <div className="grid max-w-[65ch] gap-1 justify-self-center text-center text-sm">
              {item.caption ? <p>{item.caption}</p> : null}
              {item.credit ? <p className="text-paper/70">{item.credit}</p> : null}
            </div>
          ) : (
            <span aria-hidden />
          )}

          {/* Preload neighbours so stepping is instant */}
          <div hidden>
            {[items[index - 1], items[index + 1]].map((n) =>
              n ? <Image key={n.src} src={n.src} alt="" width={n.width} height={n.height} sizes="100vw" quality={90} /> : null,
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

/** Wraps a gallery image in a button that opens the lightbox at that image. */
export function LightboxTrigger({
  items,
  index,
  children,
  forceState,
}: {
  items: LightboxItem[];
  index: number;
  children: ReactNode;
  forceState?: "hover" | "focus" | "active";
}) {
  const open = useLightbox((s) => s.open);
  const item = items[index];
  return (
    <button
      type="button"
      data-force={forceState}
      onClick={(e) => open(items, index, e.currentTarget)}
      aria-label={`Ampliar imagen: ${item?.alt ?? ""}`}
      aria-haspopup="dialog"
      className={
        "group relative block w-full cursor-zoom-in border-0 bg-transparent p-0 text-left " +
        "is-focus:outline-2 is-focus:outline-offset-4 is-focus:outline-focus " +
        "[&_img]:transition-opacity [&_img]:duration-(--dur-short) is-hover:[&_img]:opacity-90 is-active:[&_img]:opacity-80"
      }
    >
      {children}
    </button>
  );
}
