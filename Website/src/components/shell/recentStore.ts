"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { StudioMatchupView } from "@/lib/routes";

/** A player the user had open, with the game and slate date they were seen in. */
export interface RecentPlayer {
  id: string;
  gameId: string;
  date: string;
}

/** The game last read on Studio Matchup, with the reader's choices there. */
export interface RecentMatchup extends StudioMatchupView {
  gameId: string;
  date: string;
}

interface RecentState {
  /** The player last researched, so the "Players" nav item returns to them on the same slate. */
  lastPlayer: RecentPlayer | null;
  setLastPlayer: (player: RecentPlayer) => void;
  /** So a "Research matchup" link back to that game opens it as the reader left it. */
  lastMatchup: RecentMatchup | null;
  setLastMatchup: (matchup: RecentMatchup) => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      lastPlayer: null,
      setLastPlayer: (lastPlayer) => set({ lastPlayer }),
      lastMatchup: null,
      setLastMatchup: (lastMatchup) => set({ lastMatchup }),
    }),
    { name: "pickpilot.recent", version: 1 },
  ),
);
