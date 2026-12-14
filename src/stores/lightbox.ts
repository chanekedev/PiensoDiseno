import { create } from "zustand";

import type { LightboxItem } from "@/lib/content/types";

type LightboxState = {
  items: LightboxItem[];
  index: number;
  isOpen: boolean;
  /** Element that opened the lightbox, to give focus back on close. */
  returnFocus: HTMLElement | null;
  open: (items: LightboxItem[], index: number, from?: HTMLElement | null) => void;
  close: () => void;
  next: () => void;
  prev: () => void;
  go: (index: number) => void;
};

export const useLightbox = create<LightboxState>()((set, get) => ({
  items: [],
  index: 0,
  isOpen: false,
  returnFocus: null,
  open: (items, index, from = null) =>
    set({ items, index: Math.min(Math.max(index, 0), items.length - 1), isOpen: true, returnFocus: from }),
  close: () => set({ isOpen: false }),
  next: () => {
    const { index, items } = get();
    if (index < items.length - 1) set({ index: index + 1 });
  },
  prev: () => {
    const { index } = get();
    if (index > 0) set({ index: index - 1 });
  },
  go: (index) => {
    const { items } = get();
    if (index >= 0 && index < items.length) set({ index });
  },
}));
