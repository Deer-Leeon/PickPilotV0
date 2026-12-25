/**
 * NBA tape keep rules. The pull writes the save. These functions decide
 * which finals still need a tape, the last-night-first order, how a merge
 * keeps every tape already saved, and when a checkpoint rebuilds with no
 * vendor call.
 */

import { savedPlaysFromEspn, savedPlaysFromResponse, type SavedPlayGame } from "./fixtures/nba/realPlays";
import type { SavedGameId } from "./fixtures/nba/realGoat";
import type { RealScheduleRow } from "./fixtures/nba/realSchedule";

export const NBA_PLAYS_SEASON = 2026;

export interface NbaPlayFinal {
  vendorId: number;
  date: string;
  away: string;
  home: string;
  startsAt: string;
}

export interface NbaPlayPage {
  key: string;
  source: "balldontlie" | "espn";
  body: unknown;
}

export function nbaTapeKey(game: { date: string; away: string; home: string }): string {
  return `${game.date}|${game.away}|${game.home}`;
}

export function nbaCheckpointKey(vendorId: number): string {
  return `plays|${vendorId}`;
}

function tapedKeys(tapes: readonly Pick<SavedPlayGame, "date" | "away" | "home" | "plays">[]): Set<string> {
  return new Set(tapes.filter((row) => row.plays.length > 0).map(nbaTapeKey));
}

function tapeRank(date: string, lastNight: string, today: string): number {
  if (date === lastNight) return 0;
  if (date === today) return 1;
  return 2;
}

/** Last night, then today if already final, then older finals newest date first. */
export function compareNbaTapeOrder(a: NbaPlayFinal, b: NbaPlayFinal, lastNight: string, today: string): number {
  const rank = tapeRank(a.date, lastNight, today) - tapeRank(b.date, lastNight, today);
  if (rank !== 0) return rank;
  return b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt) || a.vendorId - b.vendorId;
}

/**
 * 2026-27 finals that still have no tape. A live or scheduled game is left
 * alone. A final with no vendor id cannot be asked for.
 */
export function nbaFinalsMissingTape(
  schedule: readonly Pick<RealScheduleRow, "date" | "startsAt" | "status" | "away" | "home" | "season">[],
  ids: readonly Pick<SavedGameId, "vendorId" | "date" | "away" | "home" | "season">[],
  tapes: readonly Pick<SavedPlayGame, "date" | "away" | "home" | "plays">[],
  lastNight: string,
  today: string,
  season = NBA_PLAYS_SEASON,
): NbaPlayFinal[] {
  const taped = tapedKeys(tapes);
  const byGame = new Map(ids.filter((row) => row.season === season).map((row) => [nbaTapeKey(row), row]));
  const missing: NbaPlayFinal[] = [];
  for (const row of schedule) {
    if ((row.season ?? season) !== season || row.status !== "final") continue;
    if (taped.has(nbaTapeKey(row))) continue;
    const id = byGame.get(nbaTapeKey(row));
    if (!id) continue;
    missing.push({ vendorId: id.vendorId, date: row.date, away: row.away, home: row.home, startsAt: row.startsAt });
  }
  return missing.sort((a, b) => compareNbaTapeOrder(a, b, lastNight, today));
}

/** Keep every tape already saved. An incoming tape fills a game that still has none. */
export function mergeNbaPlayTapes(saved: readonly SavedPlayGame[], incoming: readonly SavedPlayGame[]): SavedPlayGame[] {
  const rows = new Map<string, SavedPlayGame>();
  for (const row of saved) {
    if (row.plays.length === 0) continue;
    rows.set(nbaTapeKey(row), row);
  }
  for (const row of incoming) {
    if (row.plays.length === 0) continue;
    const key = nbaTapeKey(row);
    if (!rows.has(key)) rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date) || a.vendorId - b.vendorId);
}

/** Rebuild a tape from a checkpoint body. Empty plays stay missing. */
export function nbaTapeFromCheckpoint(game: NbaPlayFinal, page: NbaPlayPage | undefined): SavedPlayGame | null {
  if (!page) return null;
  const plays = page.source === "espn" ? savedPlaysFromEspn(page.body) : savedPlaysFromResponse(page.body);
  if (plays.length === 0) return null;
  return { vendorId: game.vendorId, date: game.date, away: game.away, home: game.home, plays };
}

/** A checkpoint that already holds plays is reused. The vendor is not asked. */
export function nbaTapeNeedsVendor(game: NbaPlayFinal, checkpoint: ReadonlyMap<string, NbaPlayPage>): boolean {
  return nbaTapeFromCheckpoint(game, checkpoint.get(nbaCheckpointKey(game.vendorId))) === null;
}

/** Pages of one BallDontLie plays answer, joined so a later page is not dropped. */
export function combineNbaPlayPages(pages: readonly unknown[]): unknown {
  const data = pages.flatMap((page) => {
    if (Array.isArray(page)) return page;
    if (typeof page === "object" && page !== null && Array.isArray((page as { data?: unknown }).data)) {
      return (page as { data: unknown[] }).data;
    }
    return [];
  });
  return { data };
}
