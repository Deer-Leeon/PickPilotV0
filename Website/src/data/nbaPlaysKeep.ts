/**
 * NBA tape keep rules. The pull writes the save. These functions decide
 * which live games and finals still need a tape, the live-first order, how
 * a merge grows a live tape, and when a checkpoint rebuilds with no vendor
 * call.
 */

import { savedPlaysFromEspn, savedPlaysFromResponse, type SavedPlay, type SavedPlayGame } from "./fixtures/nba/realPlays";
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

export interface NbaPlayDue extends NbaPlayFinal {
  status: "live" | "final";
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

/** A tape with no `held` is a final, so the gallery seed and older saves stay frozen. */
export function nbaTapeHeld(tape: Pick<SavedPlayGame, "held"> | undefined): "live" | "final" {
  return tape?.held === "live" ? "live" : "final";
}

function tapesByKey(tapes: readonly SavedPlayGame[]): Map<string, SavedPlayGame> {
  const rows = new Map<string, SavedPlayGame>();
  for (const row of tapes) {
    if (row.plays.length === 0) continue;
    rows.set(nbaTapeKey(row), row);
  }
  return rows;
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

/** Live games first, latest tip first, then vendor id. Finals keep the last-night order. */
export function compareNbaTapeDue(a: NbaPlayDue, b: NbaPlayDue, lastNight: string, today: string): number {
  if (a.status !== b.status) return a.status === "live" ? -1 : 1;
  if (a.status === "live") return b.startsAt.localeCompare(a.startsAt) || a.vendorId - b.vendorId;
  return compareNbaTapeOrder(a, b, lastNight, today);
}

function dueGame(
  row: Pick<RealScheduleRow, "date" | "startsAt" | "away" | "home">,
  vendorId: number,
  status: "live" | "final",
): NbaPlayDue {
  return { vendorId, date: row.date, away: row.away, home: row.home, startsAt: row.startsAt, status };
}

/**
 * 2026-27 tapes that still need a vendor ask. A live game is due even when a
 * tape is already saved. A final is due when it has no tape, or when the
 * saved tape was held while the game was live. A scheduled game is left
 * alone. A game with no vendor id cannot be asked for.
 */
export function nbaTapesDue(
  schedule: readonly Pick<RealScheduleRow, "date" | "startsAt" | "status" | "away" | "home" | "season">[],
  ids: readonly Pick<SavedGameId, "vendorId" | "date" | "away" | "home" | "season">[],
  tapes: readonly SavedPlayGame[],
  lastNight: string,
  today: string,
  season = NBA_PLAYS_SEASON,
): NbaPlayDue[] {
  const saved = tapesByKey(tapes);
  const byGame = new Map(ids.filter((row) => row.season === season).map((row) => [nbaTapeKey(row), row]));
  const due: NbaPlayDue[] = [];
  for (const row of schedule) {
    if ((row.season ?? season) !== season) continue;
    if (row.status !== "live" && row.status !== "final") continue;
    const id = byGame.get(nbaTapeKey(row));
    if (!id) continue;
    const tape = saved.get(nbaTapeKey(row));
    if (row.status === "live") {
      due.push(dueGame(row, id.vendorId, "live"));
      continue;
    }
    if (!tape || nbaTapeHeld(tape) === "live") due.push(dueGame(row, id.vendorId, "final"));
  }
  return due.sort((a, b) => compareNbaTapeDue(a, b, lastNight, today));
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
  return nbaTapesDue(schedule, ids, tapes as SavedPlayGame[], lastNight, today, season)
    .filter((game) => game.status === "final")
    .filter((game) => {
      const tape = tapes.find((row) => nbaTapeKey(row) === nbaTapeKey(game));
      return !tape || tape.plays.length === 0;
    })
    .map(({ vendorId, date, away, home, startsAt }) => ({ vendorId, date, away, home, startsAt }));
}

function lastPlayLater(saved: SavedPlay, incoming: SavedPlay): boolean {
  if (incoming.order !== saved.order) return incoming.order > saved.order;
  return incoming.clock !== saved.clock || incoming.awayScore !== saved.awayScore || incoming.homeScore !== saved.homeScore;
}

/**
 * True when the incoming tape may replace the saved one. A frozen tape stays.
 * A live tape grows when the incoming list is longer, or the same length with
 * a later last play. A final freeze may rewrite `held` even when the plays
 * did not grow.
 */
export function nbaTapeShouldReplace(saved: SavedPlayGame | undefined, incoming: SavedPlayGame): boolean {
  if (incoming.plays.length === 0) return false;
  if (!saved || saved.plays.length === 0) return true;
  if (nbaTapeHeld(saved) !== "live") return false;
  if (incoming.plays.length < saved.plays.length) return false;
  if (incoming.plays.length > saved.plays.length) return true;
  const before = saved.plays[saved.plays.length - 1];
  const after = incoming.plays[incoming.plays.length - 1];
  if (before && after && lastPlayLater(before, after)) return true;
  if (incoming.held === "final") return true;
  return incoming.pageCursor !== undefined && incoming.pageCursor !== saved.pageCursor;
}

function playOrder(row: unknown): number | null {
  if (typeof row !== "object" || row === null) return null;
  const order = (row as { order?: unknown }).order;
  return typeof order === "number" && Number.isFinite(order) ? order : null;
}

function bodyPlays(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (typeof body === "object" && body !== null && Array.isArray((body as { data?: unknown }).data)) {
    return (body as { data: unknown[] }).data;
  }
  return [];
}

/** Cursor to start a live refresh. Missing means walk from the first page. */
export function nbaLiveTapeStart(saved?: Pick<SavedPlayGame, "plays" | "pageCursor"> | null): number | undefined {
  if (!saved || saved.plays.length === 0) return undefined;
  return typeof saved.pageCursor === "number" && saved.pageCursor > 0 ? saved.pageCursor : undefined;
}

/** True when the incoming pages continue the saved tape, with no gap after the last play. */
export function liveTapeTailFits(saved: readonly SavedPlay[], incoming: readonly SavedPlay[]): boolean {
  if (incoming.length === 0) return false;
  if (saved.length === 0) return true;
  return incoming[0]!.order <= saved[saved.length - 1]!.order + 1;
}

/** Keep saved plays before the first incoming order, then the incoming tail. */
export function mergeLiveTapeTail(saved: readonly SavedPlay[], incoming: readonly SavedPlay[]): SavedPlay[] {
  if (incoming.length === 0) return [...saved];
  if (saved.length === 0) return [...incoming];
  const from = incoming[0]!.order;
  return [...saved.filter((play) => play.order < from), ...incoming];
}

/** Join a live last-page answer onto the checkpoint body already saved. */
export function mergeNbaPlayBodies(savedBody: unknown, incomingBody: unknown): unknown {
  const incoming = bodyPlays(incomingBody);
  if (incoming.length === 0) return savedBody ?? incomingBody;
  const saved = bodyPlays(savedBody);
  if (saved.length === 0) return incomingBody;
  const from = playOrder(incoming[0]);
  if (from === null) return incomingBody;
  return { data: [...saved.filter((row) => {
    const order = playOrder(row);
    return order !== null && order < from;
  }), ...incoming] };
}

/** Keep frozen tapes. A live tape is replaced when the incoming list grew or the game went final. */
export function mergeNbaPlayTapes(saved: readonly SavedPlayGame[], incoming: readonly SavedPlayGame[]): SavedPlayGame[] {
  const rows = new Map<string, SavedPlayGame>();
  for (const row of saved) {
    if (row.plays.length === 0) continue;
    rows.set(nbaTapeKey(row), row);
  }
  for (const row of incoming) {
    if (row.plays.length === 0) continue;
    const key = nbaTapeKey(row);
    const current = rows.get(key);
    if (!current || nbaTapeShouldReplace(current, row)) rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date) || a.vendorId - b.vendorId);
}

/** Rebuild a tape from a checkpoint body. Empty plays stay missing. */
export function nbaTapeFromCheckpoint(game: NbaPlayDue, page: NbaPlayPage | undefined): SavedPlayGame | null {
  if (!page) return null;
  const plays = page.source === "espn" ? savedPlaysFromEspn(page.body) : savedPlaysFromResponse(page.body);
  if (plays.length === 0) return null;
  return { vendorId: game.vendorId, date: game.date, away: game.away, home: game.home, plays, held: game.status };
}

/** A tape built from plays already parsed, keeping the last-page cursor when there is one. */
export function nbaTapeFromPlays(game: NbaPlayDue, plays: readonly SavedPlay[], pageCursor?: number): SavedPlayGame | null {
  if (plays.length === 0) return null;
  return {
    vendorId: game.vendorId,
    date: game.date,
    away: game.away,
    home: game.home,
    plays: [...plays],
    held: game.status,
    ...(pageCursor !== undefined ? { pageCursor } : {}),
  };
}

/**
 * A live refresh always asks the vendor. A final freeze of a live-held tape
 * asks again, because that checkpoint is from during the game. A missing
 * final rebuilds from a checkpoint that already holds plays.
 */
export function nbaTapeNeedsVendor(
  game: NbaPlayDue,
  checkpoint: ReadonlyMap<string, NbaPlayPage>,
  saved?: Pick<SavedPlayGame, "held" | "plays">,
): boolean {
  if (game.status === "live") return true;
  if (saved && saved.plays.length > 0 && nbaTapeHeld(saved) === "live") return true;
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
