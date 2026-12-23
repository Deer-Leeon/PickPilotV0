"use client";

import { create } from "zustand";
import type { LeaderBoardRow } from "@/lib/research/studio/leaderBoard";

/** The board's rows, so the Stand Outs panel follows its filters without a second copy in the page. */
export const useLeaderRows = create<{ rows: readonly LeaderBoardRow[] | null; publish: (rows: readonly LeaderBoardRow[] | null) => void }>((set) => ({
  rows: null,
  publish: (rows) => set({ rows }),
}));
