"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GameSection, StudioMatchupView } from "@/lib/routes";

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

/** The section last read on a game, in Classic or Broadcast, with its query in Classic's form, e.g. "?rotation=full" or "". */
export interface RecentGameTab {
  section: GameSection;
  search: string;
}

/** Enough for every game of a few nights; the oldest is forgotten first. */
const GAME_TAB_LIMIT = 24;

interface RecentState {
  /** The player last researched, in Classic or Studio, so the "Players" nav item returns to them on the same slate. */
  lastPlayer: RecentPlayer | null;
  setLastPlayer: (player: RecentPlayer) => void;
  /** So a "Research matchup" link back to that game opens it as the reader left it. */
  lastMatchup: RecentMatchup | null;
  setLastMatchup: (matchup: RecentMatchup) => void;
  /** Per game, so a "Research matchup" link in Classic or Broadcast reopens the section the reader left that game on. */
  gameTabs: Record<string, RecentGameTab>;
  rememberGameTab: (gameId: string, tab: RecentGameTab) => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set) => ({
      lastPlayer: null,
      setLastPlayer: (lastPlayer) => set({ lastPlayer }),
      lastMatchup: null,
      setLastMatchup: (lastMatchup) => set({ lastMatchup }),
      gameTabs: {},
      rememberGameTab: (gameId, tab) =>
        set(({ gameTabs }) => {
          const known = gameTabs[gameId];
          if (known && known.section === tab.section && known.search === tab.search) return {};
          // Re-adding the game moves it to the end, so the entries stay in the order they were last read.
          const rest = Object.entries(gameTabs).filter(([id]) => id !== gameId);
          return { gameTabs: Object.fromEntries([...rest, [gameId, tab]].slice(-GAME_TAB_LIMIT)) };
        }),
    }),
    { name: "pickpilot.recent", version: 1 },
  ),
);
