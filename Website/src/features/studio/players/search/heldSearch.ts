import { create } from "zustand";
import type { HeldOrder } from "@/lib/search/keptSearch";

/** Kept outside the column, so it outlasts the move to another night. */
export const useHeldSearch = create<{
  held: HeldOrder | null;
  /** How many more results were asked for, and for which query. */
  more: { query: string; extra: number };
  /** Where the results were scrolled to. */
  scroll: { query: string; top: number };
  hold: (held: HeldOrder | null, extra?: number) => void;
  showMore: (query: string, extra: number) => void;
}>((set) => ({
  held: null,
  more: { query: "", extra: 0 },
  scroll: { query: "", top: 0 },
  hold: (held, extra = 0) => set(held ? { held, more: { query: held.query, extra } } : { held: null }),
  showMore: (query, extra) => set({ more: { query, extra } }),
}));
