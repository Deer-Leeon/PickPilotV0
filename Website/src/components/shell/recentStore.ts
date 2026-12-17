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

/** A player or club opened from the search, newest first. */
export interface RecentSearch {
  kind: "player" | "team";
  id: string;
}

interface RecentState {
  /** The player last researched, so the "Players" nav item returns to them on the same slate. */
  lastPlayer: RecentPlayer | null;
  setLastPlayer: (player: RecentPlayer) => void;
  /** So a "Research matchup" link back to that game opens it as the reader left it. */
  lastMatchup: RecentMatchup | null;
  setLastMatchup: (matchup: RecentMatchup) => void;
  /** The last few search picks, so the box can show them before a query. */
  searches: RecentSearch[];
  rememberSearch: (pick: RecentSearch) => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      lastPlayer: null,
      setLastPlayer: (lastPlayer) => set({ lastPlayer }),
      lastMatchup: null,
      setLastMatchup: (lastMatchup) => set({ lastMatchup }),
      searches: [],
      rememberSearch: (pick) =>
        set((state) => ({
          searches: [pick, ...(state.searches ?? []).filter((item) => item.kind !== pick.kind || item.id !== pick.id)].slice(0, 5),
        })),
    }),
    { name: "pickpilot.recent", version: 1 },
  ),
);
