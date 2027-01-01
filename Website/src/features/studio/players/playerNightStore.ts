"use client";

import { create } from "zustand";
import type { PlayerResearch, StatId } from "@/data/types";
import type { StandOut } from "@/lib/research/standOuts/standOut";

/**
 * The night the Players page already loaded. The chart and Stand Outs both
 * read it, so a new name updates them together without asking the server.
 */
export interface PlayerNight {
  /** The night on screen, and the Eastern day the page treated as tonight. */
  date: string;
  today: string;
  /** The player the page opens on when the URL names none. */
  fallbackId: string | null;
  research: Readonly<Record<string, PlayerResearch>>;
  featured: Readonly<Record<string, StatId>>;
  /** The stats the night offers. */
  offered?: readonly StatId[];
  /** Players asked for by name. One of them with no research has none. */
  settled: ReadonlySet<string>;
  /** Board findings for this night, or the one game it is narrowed to, used when the address names no player. */
  board: readonly StandOut[];
}

/** Add research the page did not have yet. A player already on the page stays the same object. */
export function mergePlayerResearch(
  current: Readonly<Record<string, PlayerResearch>>,
  incoming: readonly PlayerResearch[],
): Readonly<Record<string, PlayerResearch>> {
  let changed = false;
  const research = { ...current };
  for (const item of incoming) {
    if (research[item.player.id]) continue;
    research[item.player.id] = item;
    changed = true;
  }
  return changed ? research : current;
}

/** The research of these players alone. */
export function researchOf(all: Readonly<Record<string, PlayerResearch>>, ids: readonly string[]): PlayerResearch[] {
  return ids.flatMap((id) => all[id] ?? []);
}

/** The address still names this night. Tonight may be omitted or written out. */
export function nightIsCurrent(night: Pick<PlayerNight, "date" | "today">, queryDate: string | null): boolean {
  if (queryDate === null || queryDate === night.today) return night.date === night.today;
  return queryDate === night.date;
}

export const usePlayerNight = create<{ night: PlayerNight | null; publish: (night: PlayerNight) => void }>((set) => ({
  night: null,
  publish: (night) => set({ night }),
}));
