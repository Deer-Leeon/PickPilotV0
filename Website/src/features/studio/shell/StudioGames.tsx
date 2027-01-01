"use client";

import { createContext, use, type ReactNode } from "react";
import type { ShellGame } from "@/data/types";
import type { ClubRecord } from "@/lib/slateTeams";

const StudioGamesContext = createContext<{ games: readonly ShellGame[]; records: readonly ClubRecord[]; revision: number }>({ games: [], records: [], revision: 0 });

/** The season on screen, for the date menu's team search. The shell is the only writer. */
export function StudioGamesProvider({ games, records, revision, children }: { games: readonly ShellGame[]; records: readonly ClubRecord[]; revision: number; children: ReactNode }) {
  return <StudioGamesContext value={{ games, records, revision }}>{children}</StudioGamesContext>;
}

export function useStudioGames(): readonly ShellGame[] {
  return use(StudioGamesContext).games;
}

/** Wins and losses for the season on screen. The date menu sorts by these and never shows them. */
export function useStudioRecords(): readonly ClubRecord[] {
  return use(StudioGamesContext).records;
}

/** The revision the shell loaded, for loading the search index. */
export function useStudioRevision(): number {
  return use(StudioGamesContext).revision;
}
