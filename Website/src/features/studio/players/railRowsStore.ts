"use client";

import { create } from "zustand";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";

/** The side card's performers, so the page can name the one just tapped before his night has arrived. */
export const useRailRows = create<{ rows: readonly BoardRow[]; publish: (rows: readonly BoardRow[]) => void }>((set) => ({
  rows: [],
  publish: (rows) => set({ rows }),
}));
