import { nbaAbbr, nextCursor, played, playedMinutes, type SavedPlayerGame, type SavedQuarter } from "./fixtures/nba/realGoat.ts";

/**
 * Steals, blocks and the first two quarters, added to saved box score rows
 * from BallDontLie's `/v1/stats`. Imported with extensions, because
 * `pull-goat` loads this without the website's loader.
 */

export type StatsGet = (url: string) => Promise<unknown | null>;

interface StatRow {
  key: string;
  game: string;
  team: string;
  min: number | null;
  pts: number;
  reb: number;
  ast: number;
  stl: number | null;
  blk: number | null;
  /** Any count above zero. */
  touched: boolean;
  /** The team's score in each of the first two quarters, as the game gives it. */
  scored: [number | null, number | null];
}

export interface NightStats {
  full: StatRow[];
  q1: StatRow[];
  q2: StatRow[];
}

const gameKey = (row: { date: string; away: string; home: string }) => `${row.date}|${row.away}|${row.home}`;
const rowKey = (row: { date: string; away: string; home: string; playerId: number }) => `${gameKey(row)}|${row.playerId}`;

const record = (value: unknown): Record<string, unknown> | null => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const count = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

export function statsUrl(date: string, period: 0 | 1 | 2, cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/v1/stats");
  url.searchParams.append("dates[]", date);
  url.searchParams.set("period", String(period));
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

/** The rows of finished games on one page. */
export function statRows(body: unknown): StatRow[] {
  const data = record(body)?.data;
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const row = record(item);
    const game = record(row?.game);
    const teamNode = record(row?.team);
    const playerId = count(record(row?.player)?.id);
    const team = nbaAbbr(teamNode?.abbreviation);
    const date = typeof game?.date === "string" ? game.date.slice(0, 10) : null;
    const pts = count(row?.pts);
    const reb = count(row?.reb);
    const ast = count(row?.ast);
    if (!row || !game || !team || !date || playerId === null || pts === null || reb === null || ast === null) return [];
    if (game.status_state !== "final" && !String(game.status ?? "").toLowerCase().includes("final")) return [];
    const side = teamNode?.id === game.home_team_id ? "home" : "visitor";
    // A team plays once a night, so the date and the player name the row.
    return [{
      key: `${date}|${playerId}`,
      game: String(game.id),
      team,
      min: playedMinutes(typeof row.min === "number" ? String(row.min) : row.min),
      pts, reb, ast,
      stl: count(row.stl),
      blk: count(row.blk),
      touched: ["pts", "reb", "ast", "stl", "blk", "turnover", "pf", "fga", "fta"].some((field) => (count(row[field]) ?? 0) > 0),
      scored: [count(game[`${side}_q1`]), count(game[`${side}_q2`])] as [number | null, number | null],
    }];
  });
}

async function walk(get: StatsGet, date: string, period: 0 | 1 | 2): Promise<StatRow[] | null> {
  const rows: StatRow[] = [];
  let cursor: number | undefined;
  for (let guard = 0; guard < 20; guard += 1) {
    const body = await get(statsUrl(date, period, cursor));
    if (body === null || !Array.isArray(record(body)?.data)) return null;
    rows.push(...statRows(body));
    const next = nextCursor(body);
    if (!next) return rows;
    cursor = next;
  }
  return null;
}

/** One night's full and quarter rows. Null when a page is missing, because an absent player would look as if he sat out. */
export async function fetchNightStats(get: StatsGet, date: string, needFull = true): Promise<NightStats | null> {
  const full = needFull ? await walk(get, date, 0) : [];
  if (!full) return null;
  const q1 = await walk(get, date, 1);
  if (!q1) return null;
  const q2 = await walk(get, date, 2);
  return q2 ? { full, q1, q2 } : null;
}

const lacksDefense = (row: SavedPlayerGame) => played(row.min) && (row.stl === undefined || row.blk === undefined);
const lacksQuarters = (row: SavedPlayerGame) => played(row.min) && (row.q1 === undefined || row.q2 === undefined);

export function needsFullStats(rows: readonly SavedPlayerGame[], date: string): boolean {
  return rows.some((row) => row.date === date && lacksDefense(row));
}

/** Nights with a finished game still missing fields, newest first. */
export function nightsToFill(rows: readonly SavedPlayerGame[], open: ReadonlySet<string> = new Set()): string[] {
  const nights = new Set<string>();
  for (const row of rows) if ((lacksDefense(row) || lacksQuarters(row)) && !open.has(gameKey(row))) nights.add(row.date);
  return [...nights].sort().reverse();
}

/** Quarter minutes are rounded, so a row under half a minute counts when it holds a stat. */
const inQuarter = (row: StatRow | undefined): SavedQuarter | null => (row && (played(row.min) || row.touched) ? [row.pts, row.reb, row.ast] : null);

/** Whether one game's quarters agree with its box score and with the score of each quarter. */
function quartersFit(box: readonly SavedPlayerGame[], quarters: readonly StatRow[][]): boolean {
  const byKey = new Map(box.map((row) => [`${row.date}|${row.playerId}`, row]));
  const sums = new Map<string, number[]>();
  for (const [index, rows] of quarters.entries()) {
    const teams = new Map<string, { sum: number; scored: number | null }>();
    for (const row of rows) {
      const saved = byKey.get(row.key);
      if (!saved) {
        if (row.touched) return false;
        continue;
      }
      const team = teams.get(row.team) ?? { sum: 0, scored: row.scored[index] ?? null };
      team.sum += row.pts;
      teams.set(row.team, team);
      const sum = sums.get(row.key) ?? [0, 0, 0];
      sums.set(row.key, [sum[0]! + row.pts, sum[1]! + row.reb, sum[2]! + row.ast]);
    }
    if (teams.size < 2) return false;
    for (const { sum, scored } of teams.values()) if (scored !== null && sum !== scored) return false;
  }
  for (const [key, [pts, reb, ast]] of sums) {
    const saved = byKey.get(key)!;
    if (pts! > saved.pts || reb! > saved.reb || ast! > saved.ast) return false;
  }
  return true;
}

export interface FilledStats {
  rows: SavedPlayerGame[];
  filled: number;
  /** Games whose quarters were left out, as "2026-12-08|BOS|ATL". */
  rejected: string[];
}

/** The rows with the missing fields added. A game whose quarters do not add up keeps them absent, to be tried again. */
export function fillStats(rows: readonly SavedPlayerGame[], stats: NightStats): FilledStats {
  const index = (list: readonly StatRow[]) => new Map(list.map((row) => [row.key, row]));
  const [full, q1, q2] = [index(stats.full), index(stats.q1), index(stats.q2)];
  const dates = new Set([...stats.full, ...stats.q1, ...stats.q2].map((row) => row.key.slice(0, 10)));
  const games = new Map<string, SavedPlayerGame[]>();
  for (const row of rows) {
    if (!dates.has(row.date)) continue;
    const key = gameKey(row);
    games.set(key, [...(games.get(key) ?? []), row]);
  }
  const fits = new Set<string>();
  const rejected: string[] = [];
  for (const [key, box] of games) {
    if (!box.some(lacksQuarters)) continue;
    const teams = new Set([box[0]!.away, box[0]!.home]);
    const mine = (list: readonly StatRow[]) => list.filter((row) => teams.has(row.team) && row.key.startsWith(box[0]!.date));
    if (quartersFit(box, [mine(stats.q1), mine(stats.q2)])) fits.add(key);
    else rejected.push(key);
  }
  let filled = 0;
  const next = rows.map((row) => {
    if (!dates.has(row.date) || !played(row.min)) return row;
    const key = `${row.date}|${row.playerId}`;
    const whole = full.get(key);
    const defense = lacksDefense(row) && whole && whole.stl !== null && whole.blk !== null;
    const quarters = lacksQuarters(row) && fits.has(gameKey(row));
    if (!defense && !quarters) return row;
    filled += 1;
    return {
      ...row,
      ...(defense ? { stl: whole.stl!, blk: whole.blk! } : {}),
      ...(quarters ? { q1: inQuarter(q1.get(key)), q2: inQuarter(q2.get(key)) } : {}),
    };
  });
  return { rows: next, filled, rejected };
}

/** Fresh box score rows with the filled fields of the rows they replace. Quarters go when the box score was corrected. */
export function keepFilledStats(saved: readonly SavedPlayerGame[], fresh: readonly SavedPlayerGame[]): SavedPlayerGame[] {
  const held = new Map(saved.filter((row) => row.stl !== undefined || row.q1 !== undefined).map((row) => [rowKey(row), row]));
  if (held.size === 0) return [...fresh];
  const corrected = new Set<string>();
  for (const row of fresh) {
    const old = held.get(rowKey(row));
    if (old && (old.pts !== row.pts || old.reb !== row.reb || old.ast !== row.ast)) corrected.add(gameKey(row));
  }
  return fresh.map((row) => {
    const old = held.get(rowKey(row));
    if (!old) return row;
    return {
      ...row,
      ...(row.stl === undefined && old.stl !== undefined ? { stl: old.stl, blk: old.blk } : {}),
      ...(old.q1 !== undefined && old.q2 !== undefined && !corrected.has(gameKey(row)) ? { q1: old.q1, q2: old.q2 } : {}),
    };
  });
}

/** One night's box scores after a new answer. A game the answer left out, or sent with no players, keeps its saved rows. */
export function mergeNightBox(saved: readonly SavedPlayerGame[], fresh: readonly SavedPlayerGame[]): SavedPlayerGame[] {
  const answered = new Set(fresh.map(gameKey));
  return [...saved.filter((row) => !answered.has(gameKey(row))), ...keepFilledStats(saved, fresh)];
}
