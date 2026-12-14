import Link from "next/link";

import type { ForcedState } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import type { CollectionRef } from "@/lib/content/types";

/*
 * Tags are the body face a step smaller, sentence case, untracked, in ink:
 * the brand is monochrome, so a collection is told apart by its name, never
 * by a colour. Links carry hover, focus, active; they have no disabled state
 * (a tag that goes nowhere is not rendered).
 */

const linkStates =
  "relative rounded-[2px] underline decoration-transparent decoration-1 underline-offset-[0.2em] " +
  "transition-[text-decoration-color,color] duration-(--dur-short) ease-out " +
  "is-hover:decoration-current is-active:text-ink-2 " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus " +
  /* 44px tall hit area without changing the look */
  "before:absolute before:-inset-x-1 before:-inset-y-3 before:content-['']";

/** A collection, as a quiet text link: "Branding". */
export function CollectionTag({
  collection,
  forceState,
  className = "",
}: {
  collection: CollectionRef;
  forceState?: Exclude<ForcedState, "disabled" | "loading">;
  className?: string;
}) {
  return (
    <Link
      href={routes.collection(collection.slug)}
      className={`text-sm text-ink-2 ${linkStates} ${className}`}
      data-force={forceState}
    >
      {collection.name}
    </Link>
  );
}

/** A tool the work was made with, as an outlined chip that filters search: "Figma". */
export function SoftwareTag({
  name,
  slug,
  forceState,
}: {
  name: string;
  slug: string;
  forceState?: Exclude<ForcedState, "disabled" | "loading">;
}) {
  return (
    <Link
      href={routes.software(slug)}
      className={
        "relative inline-flex min-h-8 items-center rounded-pill border border-rule px-3 text-sm text-ink no-underline " +
        "transition-[background-color,border-color] duration-(--dur-short) ease-out " +
        "is-hover:border-ink is-hover:bg-paper-2 is-active:bg-paper-3 " +
        "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus " +
        "before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-['']"
      }
      data-force={forceState}
    >
      {name}
    </Link>
  );
}

/** A plain fact about the post: "Patrocinado" is a disclosure, so it always shows in words. */
export function PostLabel({ children, tone = "plain" }: { children: string; tone?: "plain" | "disclosure" }) {
  return tone === "disclosure" ? (
    <span className="inline-flex min-h-6 items-center rounded-pill border border-ink px-2 text-sm leading-none text-ink">
      {children}
    </span>
  ) : (
    <span className="text-sm text-muted">{children}</span>
  );
}
