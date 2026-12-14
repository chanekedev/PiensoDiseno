"use client";

import { Children, useLayoutEffect, useRef, type ReactNode } from "react";

/*
 * Masonry on CSS grid: 1 column under 40rem, 2 to 60rem, 3 to 75rem, 4 above.
 * Rows are 4px tall and each item spans as many as its height needs, measured
 * with a ResizeObserver (images keep their own ratio, so heights differ).
 * Without JS, or before it runs, items fall into an ordinary aligned grid,
 * which is still readable. Reading order stays the DOM order, row by row.
 * Images inside are lazy by default (next/image); pass priority to the first
 * cards above the fold from the page.
 */

const ROW = 4; // px, matches auto-rows-[4px]

export function MasonryGrid({ children, label }: { children: ReactNode; label?: string }) {
  const listRef = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const place = (item: HTMLElement) => {
      const inner = item.firstElementChild as HTMLElement | null;
      if (!inner) return;
      const h = inner.getBoundingClientRect().height;
      const span = Math.ceil(h / ROW);
      item.style.gridRowEnd = `span ${span}`;
    };

    const items = Array.from(list.children) as HTMLElement[];
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const item = (entry.target as HTMLElement).parentElement;
        if (item) place(item);
      }
    });
    for (const item of items) {
      place(item);
      if (item.firstElementChild) observer.observe(item.firstElementChild);
    }
    list.dataset.masonry = "on";
    return () => {
      observer.disconnect();
      delete list.dataset.masonry;
    };
  }, [children]);

  return (
    <ul
      ref={listRef}
      role="list"
      aria-label={label}
      className={
        "m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-x-(--gap-columns) gap-y-6 p-0 " +
        "min-[40rem]:grid-cols-[repeat(2,minmax(0,1fr))] min-[60rem]:grid-cols-[repeat(3,minmax(0,1fr))] " +
        "min-[75rem]:grid-cols-[repeat(4,minmax(0,1fr))] " +
        /* once measured, rows collapse to 4px tracks with no gap; each item's bottom padding is the gap */
        "data-[masonry=on]:auto-rows-[4px] data-[masonry=on]:items-start data-[masonry=on]:gap-y-0"
      }
    >
      {Children.map(children, (child) => (
        <li className="min-w-0">
          <div className="pb-6">{child}</div>
        </li>
      ))}
    </ul>
  );
}
