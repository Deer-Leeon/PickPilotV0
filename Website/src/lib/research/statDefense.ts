import type { PlayerGameLogEntry, PlayerResearch, RankWindowPack, RankWindows, StatId, UpcomingGameContext } from "@/data/types";
import { defenseGroup, enteringRankWindows, type DefenseGroup, type GroupPointsNight } from "./oppRanks";
import { getStatValue, type BoxScoreStats } from "./stats";

/**
 * How much of each stat a team allows per game to a position group, ranked
 * from earlier games. 1 allows the least. Packed ranks follow this order, so
 * a new stat goes at the end. Points keep the rank the log already carries.
 */
export const DEFENSE_STATS = ["REB", "AST", "3PM", "FTA", "TOV", "PR", "PA", "RA", "PRA", "DD", "TD", "STL", "BLK", "SB", "PF", "FSPP", "Q1PTS", "Q1REB", "Q1AST", "H1PTS"] as const satisfies readonly StatId[];

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
const NONE = "-";
const INDEX = new Map<StatId, number>(DEFENSE_STATS.map((stat, index) => [stat, index]));
// Both fantasy scores share their weights.
INDEX.set("FSUD", INDEX.get("FSPP")!);

/** One character a stat. */
export function packDefense(ranks: readonly (number | null | undefined)[]): string {
  return ranks.map((rank) => (rank ? (ALPHABET[rank] ?? NONE) : NONE)).join("");
}

/** The rank packed for a stat. Undefined when the stat has no place there, null when it has no rank. */
export function defenseRank(packed: string | undefined, stat: StatId): number | null | undefined {
  const index = INDEX.get(stat);
  if (packed === undefined || index === undefined) return undefined;
  const rank = ALPHABET.indexOf(packed[index] ?? NONE);
  return rank > 0 ? rank : null;
}

export interface DefenseRow {
  date: string;
  away: string;
  home: string;
  team: string;
  position: string;
  box: BoxScoreStats;
}

interface Side {
  date: string;
  team: string;
  totals: number[];
  /** Stats some player of the game lacked. */
  unknown: boolean[];
  /** Period stats somebody recorded. */
  seen: boolean[];
}

const PERIODS = new Set(DEFENSE_STATS.flatMap((stat, index) => (stat.startsWith("Q1") || stat.startsWith("H1") ? [index] : [])));

function defenseSides(rows: readonly DefenseRow[], group: DefenseGroup): Side[] {
  const games = new Map<string, { sides: Map<string, Side>; played: Set<string>; unknown: boolean[]; seen: boolean[] }>();
  for (const row of rows) {
    const id = `${row.date}|${row.away}|${row.home}`;
    let game = games.get(id);
    if (!game) {
      const unknown = DEFENSE_STATS.map(() => false);
      const seen = DEFENSE_STATS.map(() => false);
      const side = (team: string): Side => ({ date: row.date, team, totals: DEFENSE_STATS.map(() => 0), unknown, seen });
      game = { sides: new Map([[row.away, side(row.away)], [row.home, side(row.home)]]), played: new Set(), unknown, seen };
      games.set(id, game);
    }
    game.played.add(row.team);
    const side = game.sides.get(row.team === row.away ? row.home : row.away);
    if (!side) continue;
    const mine = defenseGroup(row.position) === group;
    DEFENSE_STATS.forEach((stat, index) => {
      const period = PERIODS.has(index);
      if (!mine && (!period || game.seen[index])) return;
      const value = getStatValue(row.box, stat);
      if (value === null) {
        if (!period) game.unknown[index] = true;
        return;
      }
      game.seen[index] = true;
      if (mine) side.totals[index]! += value;
    });
  }
  return [...games.values()].filter((game) => game.played.size === 2).flatMap((game) => [...game.sides.values()]);
}

function packDefenseWindow(sides: readonly Side[], columns: readonly (Record<"all" | "l5" | "l10" | "l15", Map<string, number>> | null)[], window: "all" | "l5" | "l10" | "l15"): Map<string, string> {
  const packed = new Map<string, string>();
  for (const side of sides) {
    const key = `${side.date}|${side.team}`;
    const ranks = columns.map((column) => column?.[window].get(key));
    if (ranks.some((rank) => rank !== undefined)) packed.set(key, packDefense(ranks));
  }
  return packed;
}

function defenseColumns(sides: readonly Side[], limits?: { minGames: number; minTeams: number }) {
  return DEFENSE_STATS.map((_, index) => {
    const nights: GroupPointsNight[] = sides.flatMap((side) =>
      side.unknown[index] || (PERIODS.has(index) && !side.seen[index]) ? [] : [{ date: side.date, team: side.team, points: side.totals[index]! }],
    );
    return nights.length === 0 ? null : enteringRankWindows(nights, [], limits?.minGames, limits?.minTeams);
  });
}

/** Packed ranks by "date|team" for one season and group. */
export function statDefense(rows: readonly DefenseRow[], group: DefenseGroup, limits?: { minGames: number; minTeams: number; recent?: number }): Map<string, string> {
  const sides = defenseSides(rows, group);
  const columns = defenseColumns(sides, limits);
  if (limits?.recent === 5) return packDefenseWindow(sides, columns, "l5");
  if (limits?.recent === 10) return packDefenseWindow(sides, columns, "l10");
  if (limits?.recent === 15) return packDefenseWindow(sides, columns, "l15");
  return packDefenseWindow(sides, columns, "all");
}

/** Packed All, L5, L10 and L15 ranks from one scan of the rows. */
export function statDefenseWindows(rows: readonly DefenseRow[], group: DefenseGroup, limits?: { minGames: number; minTeams: number }): Record<"all" | "l5" | "l10" | "l15", Map<string, string>> {
  const sides = defenseSides(rows, group);
  const columns = defenseColumns(sides, limits);
  return {
    all: packDefenseWindow(sides, columns, "all"),
    l5: packDefenseWindow(sides, columns, "l5"),
    l10: packDefenseWindow(sides, columns, "l10"),
    l15: packDefenseWindow(sides, columns, "l15"),
  };
}

/** The opponent's rank against this stat. Older files answer with the points rank. */
export function rankFor(game: Pick<UpcomingGameContext, "oppRanks" | "def">, stat: StatId): number | null {
  const rank = defenseRank(game.def, stat);
  return rank === undefined ? game.oppRanks.dvp : rank;
}

function rankedWindow(pack: RankWindowPack | undefined, stat: StatId): RankWindowPack | undefined {
  if (!pack) return pack;
  const dvp = pack.def === undefined ? null : (defenseRank(pack.def, stat) ?? null);
  return dvp === pack.dvp ? pack : { ...pack, dvp };
}

function ranked<T extends Pick<UpcomingGameContext, "oppRanks" | "def"> & { rankWindows?: RankWindows }>(game: T, stat: StatId): T {
  // In a file with these ranks, a game without them has too little history.
  const dvp = game.def === undefined ? null : rankFor(game, stat);
  const windows = game.rankWindows
    ? {
        l5: rankedWindow(game.rankWindows.l5, stat) ?? game.rankWindows.l5,
        l10: rankedWindow(game.rankWindows.l10, stat) ?? game.rankWindows.l10,
        l15: rankedWindow(game.rankWindows.l15, stat) ?? game.rankWindows.l15,
      }
    : undefined;
  const next = dvp === game.oppRanks.dvp ? game : { ...game, oppRanks: { ...game.oppRanks, dvp } };
  return windows ? { ...next, rankWindows: windows } : next;
}

/** The research with each opponent's rank against `stat` in place of the points rank. */
export function researchForStat<T extends Pick<PlayerResearch, "gameLog" | "priorLog" | "upcoming"> & { olderLog?: PlayerResearch["olderLog"] }>(research: T, stat: StatId): T {
  const older = research.olderLog ?? [];
  if (stat === "PTS" || (research.upcoming.def === undefined && !research.gameLog.some((game) => game.def) && !research.priorLog.some((game) => game.def) && !older.some((game) => game.def))) return research;
  const each = (games: readonly PlayerGameLogEntry[]) => games.map((game) => ranked(game, stat));
  return { ...research, gameLog: each(research.gameLog), priorLog: each(research.priorLog), olderLog: each(older), upcoming: ranked(research.upcoming, stat) };
}
