"use client";

import { ChevronDown, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { ButtonLink, type ForcedState } from "@/components/ui/button";
import type { CollectionRef } from "@/lib/content/types";
import { routes } from "@/lib/routes";

/** A bar control: text button or link, 44px tall, quiet until touched. */
export const navItem =
  "relative inline-flex min-h-11 items-center gap-2 rounded-pill border-0 bg-transparent px-3 text-md text-ink no-underline " +
  "transition-[background-color] duration-(--dur-short) ease-out cursor-pointer " +
  "is-hover:bg-paper-2 is-active:bg-paper-3 aria-expanded:bg-paper-3 " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

const iconProps = { "aria-hidden": true, size: 20, strokeWidth: 1.5 } as const;

/* ---------------------------------------------------------------- Colecciones */

/**
 * "Colecciones" opens a sheet under the bar with every collection set at title
 * size, four columns. A disclosure, not a menu: plain links, Tab moves through
 * them, Esc or a click outside closes and gives focus back to the button.
 */
export function CollectionsDisclosure({
  collections,
  forceState,
  defaultOpen = false,
}: {
  collections: CollectionRef[];
  forceState?: Exclude<ForcedState, "disabled" | "loading">;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Navigating closes the sheet.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={navItem}
        aria-expanded={open}
        aria-controls={id}
        data-force={forceState}
        onClick={() => setOpen((o) => !o)}
      >
        Colecciones
        <ChevronDown {...iconProps} className={`transition-transform duration-(--dur-short) ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        id={id}
        hidden={!open}
        className="absolute inset-x-0 top-full z-(--z-dropdown) border-b border-rule bg-paper"
      >
        <nav aria-label="Colecciones" className="shell grid gap-8 py-10">
          <ul
            role="list"
            className="m-0 grid list-none grid-cols-[repeat(2,minmax(0,1fr))] gap-x-(--gap-columns) gap-y-3 p-0 min-[75rem]:grid-cols-[repeat(4,minmax(0,1fr))]"
          >
            {collections.map((c) => (
              <li key={c.slug}>
                <Link href={routes.collection(c.slug)} className={sheetLink}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={routes.collections} className="justify-self-start text-md underline is-hover:no-underline">
            Ver todas las colecciones
          </Link>
        </nav>
      </div>
    </div>
  );
}

const sheetLink =
  "inline-block py-1 text-title font-bold leading-tight tracking-[-0.01em] no-underline decoration-1 underline-offset-[0.14em] " +
  "is-hover:underline is-active:text-ink-2 is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

/* ---------------------------------------------------------------- Búsqueda */

function SearchForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const id = useId();
  return (
    <form role="search" action={routes.search()} method="get" className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <label htmlFor={id} className="text-sm text-muted">
        Busca proyectos, estudios, colecciones o programas
      </label>
      <div className="flex items-center gap-3 border-b-2 border-ink pb-2">
        <Search aria-hidden size={24} strokeWidth={1.5} className="shrink-0" />
        <input
          id={id}
          name="q"
          type="search"
          required
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          className="min-w-0 flex-1 border-0 bg-transparent py-2 text-2xl font-bold text-ink outline-none placeholder:text-muted placeholder:font-normal"
          placeholder="Identidad, Figma…"
        />
      </div>
    </form>
  );
}

/**
 * "Buscar" is a link to /buscar that works without JS; with JS it opens a
 * search dialog over the page instead of navigating.
 */
export function SearchLauncher({ forceState }: { forceState?: Exclude<ForcedState, "disabled" | "loading"> }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Link
        href={routes.search()}
        className={navItem}
        data-force={forceState}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          dialogRef.current?.showModal();
        }}
      >
        <Search {...iconProps} />
        Buscar
      </Link>
      <dialog
        ref={dialogRef}
        aria-label="Buscar"
        className="m-0 mt-0 w-screen max-w-none border-0 border-b border-rule bg-paper p-0 text-ink backdrop:bg-ink/40"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="shell grid grid-cols-[minmax(0,1fr)_auto] items-end gap-6 py-10">
          <SearchForm autoFocus />
          <form method="dialog">
            <button type="submit" className={navItem} aria-label="Cerrar búsqueda">
              <X aria-hidden size={24} strokeWidth={1.5} />
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}

/* ---------------------------------------------------------------- Móvil */

/** Under 60rem everything folds into one full-screen menu. */
export function MobileMenu({
  collections,
  siteLinks,
}: {
  collections: CollectionRef[];
  siteLinks: { label: string; href: string }[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        className={navItem}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Menu {...iconProps} />
        Menú
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Menú"
        className="m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-paper p-0 text-ink"
      >
        <div className="shell grid grid-cols-[minmax(0,1fr)] gap-10 pb-16">
          <div className="flex h-16 items-center justify-end">
            <form method="dialog">
              <button type="submit" className={navItem}>
                <X {...iconProps} />
                Cerrar
              </button>
            </form>
          </div>
          <SearchForm />
          <nav aria-label="Colecciones" className="grid gap-4">
            <h2 className="text-lg">Colecciones</h2>
            <ul role="list" className="m-0 grid list-none grid-cols-[repeat(2,minmax(0,1fr))] gap-x-4 gap-y-2 p-0">
              {collections.map((c) => (
                <li key={c.slug}>
                  <Link href={routes.collection(c.slug)} className={sheetLink}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ButtonLink href={routes.submit} variant="primary" className="justify-self-start">
            Publica tu proyecto
          </ButtonLink>
          <ul role="list" className="m-0 grid list-none gap-1 p-0">
            {siteLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`${navItem} -ml-3`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
