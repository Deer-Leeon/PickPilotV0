import type { LeaderCategory } from "@/data/types";
import { gradeRank, isTopGrade } from "@/lib/research/grades";
import { DEFAULT_LEADER_WINDOW, LEADER_WINDOWS, leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import type { LeaderBoardRow } from "./leaderBoard";

export const STUDIO_MARKETS = ["ALL", "PTS", "REB", "AST", "3PM", "COMBO"] as const;
export type StudioMarket = (typeof STUDIO_MARKETS)[number];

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
    market: STUDIO_MARKETS.find((market) => market === query.market) ?? STUDIO_LEADERS_DEFAULTS.market,
    gradeA: query.grade === "A",
    window: STUDIO_LEADER_WINDOWS.find((window) => window === query.window) ?? STUDIO_LEADERS_DEFAULTS.window,
  };
}

/** The posted player props the board lists for the date, game, market, grade and search on screen. */
export function filterStudioLeaders<Row extends LeaderBoardRow>(rows: readonly Row[], { date, gameId, market, gradeA, query = "" }: StudioLeaderFilter): Row[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (row.kind !== "player" || row.price === 0 || row.date !== date) return false;
    if (gameId && row.gameId !== gameId) return false;
    if (!matchesMarket(row.category, market)) return false;
    if (gradeA && (!row.grade || !isTopGrade(row.grade))) return false;
    return needle === "" || row.name.toLowerCase().includes(needle);
  });
}

export const STUDIO_MARKET_LABELS: Record<StudioMarket, string> = {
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
      return right.row.price - left.row.price;
    })
    .map((entry) => entry.row);
}

function gradeScore(row: LeaderBoardRow): number {
  return row.grade ? gradeRank(row.grade) : Number.POSITIVE_INFINITY;
}

export function matchesMarket(category: LeaderCategory, market: StudioMarket): boolean {
  return market === "ALL" || category === market;
}
