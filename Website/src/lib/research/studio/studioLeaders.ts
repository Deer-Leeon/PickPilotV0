import type { LeaderCategory, StatId } from "@/data/types";
import { isStatId, STAT_FAMILIES, STAT_IDS } from "@/lib/research/stats";
import { gradeRank, isTopGrade } from "@/lib/research/grades";
import { DEFAULT_LEADER_WINDOW, LEADER_WINDOWS, leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { listedLeader, type LeaderBoardRow } from "./leaderBoard";

export const STUDIO_MARKETS = ["ALL", "PTS", "REB", "AST", "3PM", "COMBO"] as const;
/** One stat, every combo (older links), or all of them. */
export type StudioMarket = (typeof STUDIO_MARKETS)[number] | StatId;

/** Every value `?market=` can hold. */
export const LEADER_MARKETS: readonly StudioMarket[] = ["ALL", "COMBO", ...STAT_IDS];

export function readLeaderMarket(value: unknown): StudioMarket {
  return LEADER_MARKETS.find((market) => market === value) ?? "ALL";
}

export const STUDIO_LEADER_WINDOWS = LEADER_WINDOWS;

/** The board's view when the URL names none: the last ten, every market, every grade. */
export const STUDIO_LEADERS_DEFAULTS: { window: LeaderWindow; market: StudioMarket } = { window: DEFAULT_LEADER_WINDOW, market: "ALL" };

export interface StudioLeaderFilter {
  date: string;
  /** Null is every game of the date. */
  gameId: string | null;
  market: StudioMarket;
  gradeA: boolean;
  /** The search box. The Stand Outs panel leaves it out. */
  query?: string;
}

/** The board's view an address asks for, read as the page reads it. A value the board does not know is its default. */
export function studioLeadersQuery(query: Record<string, string | string[] | undefined>, gameIds: readonly string[]): { gameId: string | null; market: StudioMarket; gradeA: boolean; window: LeaderWindow } {
  return {
    gameId: gameIds.find((id) => id === query.game) ?? null,
    market: readLeaderMarket(query.market),
    gradeA: query.grade === "A",
    window: STUDIO_LEADER_WINDOWS.find((window) => window === query.window) ?? STUDIO_LEADERS_DEFAULTS.window,
  };
}

/** The posted player props the board lists for the date, game, market, grade and search on screen. */
export function filterStudioLeaders<Row extends LeaderBoardRow>(rows: readonly Row[], { date, gameId, market, gradeA, query = "" }: StudioLeaderFilter): Row[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (!listedLeader(row) || row.date !== date) return false;
    if (gameId && row.gameId !== gameId) return false;
    if (!matchesMarket(row.category, market, row.target.kind === "player" ? row.target.stat : undefined)) return false;
    if (gradeA && (!row.grade || !isTopGrade(row.grade))) return false;
    return needle === "" || row.name.toLowerCase().includes(needle);
  });
}

export const STUDIO_MARKET_LABELS: Record<(typeof STUDIO_MARKETS)[number], string> = {
  ALL: "All props",
  PTS: "PTS",
  REB: "REB",
  AST: "AST",
  "3PM": "3PM",
  COMBO: "Combos",
};

/**
 * Highest hit rate first, then the better stored grade, then the better price.
 * A window with no record is left out.
 */
export function rankStudioLeaders<Row extends LeaderBoardRow>(rows: readonly Row[], window: LeaderWindow): Row[] {
  return rows
    .flatMap((row) => {
      const record = leaderWindowRecord(row, window);
      return record && record.sample > 0 ? [{ row, rate: record.hits / record.sample }] : [];
    })
    .sort((left, right) => {
      if (left.rate !== right.rate) return right.rate - left.rate;
      const byGrade = gradeScore(left.row) - gradeScore(right.row);
      if (byGrade !== 0) return byGrade;
      // A pick without a price comes after the priced ones.
      if ((left.row.price === 0) !== (right.row.price === 0)) return left.row.price === 0 ? 1 : -1;
      return right.row.price - left.row.price;
    })
    .map((entry) => entry.row);
}

function gradeScore(row: LeaderBoardRow): number {
  return row.grade ? gradeRank(row.grade) : Number.POSITIVE_INFINITY;
}

export function matchesMarket(category: LeaderCategory, market: StudioMarket, stat?: StatId): boolean {
  if (market === "ALL") return true;
  return market === "COMBO" || !stat ? category === market : stat === market;
}

/** The market's name in the grouped menu. */
export function leaderMarketLabel(market: StudioMarket): string {
  return isStatId(market) ? STAT_FAMILIES[market].label : STUDIO_MARKET_LABELS[market];
}

export interface LeaderMarketOffer {
  stats: StatId[];
  counts: Map<StatId, number>;
  total: number;
}

/** The stats these rows hold, with how many props each has. The chosen one stays listed. */
export function leaderMarketOffer(rows: readonly LeaderBoardRow[], chosen: StudioMarket = "ALL"): LeaderMarketOffer {
  const counts = new Map<StatId, number>();
  for (const { target } of rows) if (target.kind === "player") counts.set(target.stat, (counts.get(target.stat) ?? 0) + 1);
  return { stats: STAT_IDS.filter((stat) => counts.has(stat) || stat === chosen), counts, total: rows.length };
}

/** How many leaders are drawn at a time. */
export const LEADER_BATCH = 60;

/** Enough rows to include the one at `index`. */
export function leadersThrough(index: number): number {
  return Math.max(LEADER_BATCH, Math.ceil((index + 1) / LEADER_BATCH) * LEADER_BATCH);
}
