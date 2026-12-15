"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const item =
  "relative inline-flex min-h-11 items-center rounded-pill px-3 text-md no-underline transition-[background-color] duration-(--dur-short) " +
  "is-hover:bg-paper-2 is-active:bg-paper-3 aria-[current=page]:bg-ink aria-[current=page]:text-paper " +
  "is-focus:outline-2 is-focus:outline-offset-2 is-focus:outline-focus";

export function StudioNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Estudio" className="flex flex-wrap items-center gap-1">
      {links.map((l) => {
        const current = l.href === "/estudio" ? pathname === l.href : pathname.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={item} aria-current={current ? "page" : undefined}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
