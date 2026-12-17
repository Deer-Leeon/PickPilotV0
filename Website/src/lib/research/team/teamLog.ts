import type { Game, GameStatus, MatchupSample } from "@/data/types";
import { DEFAULT_SEASON, PRIOR_SEASON, seasonOfDate, type SeasonYear } from "@/lib/season";

/** Win is the chart's default and stays out of the URL. */
export const TEAM_RESULT_MARKETS = ["win", "spread", "total"] as const;
export type TeamResultMarket = (typeof TEAM_RESULT_MARKETS)[number];

export const TEAM_RESULT_DEFAULT_MARKET: TeamResultMarket = "win";

/** How one decided game landed. A push stays in the log and leaves the rate. */
export type TeamMark = "hit" | "miss" | "push";

/** Points, rebounds and assists summed from the box score. Absent when that game has no played rows. */
export interface TeamBoxLine {
  date: string;
  teamId: string;
  opponentId: string;
  pts: number;
  reb: number;
  ast: number;
}

/** The schedule fields the team page needs. Scores are null unless the game is final. */
export interface ScheduleNight {
  id: string;
  date: string;
  startsAt: string;
  status: GameStatus;
  awayId: string;
  homeId: string;
  awayScore: number | null;
  homeScore: number | null;
  spreadAway: number | null;
  spreadHome: number | null;
  total: number | null;
  moneylineAway: number | null;
  moneylineHome: number | null;
}

/** One of this club's games, with the lines on their side. */
export interface TeamNight {
  id: string;
  date: string;
  startsAt: string;
  status: GameStatus;
  opponentId: string;
  atHome: boolean;
  /** Null unless the game is final and a score was saved. */
  score: number | null;
  opponentScore: number | null;
  /** Their spread. Null when no line was saved. */
  spread: number | null;
  /** The game total. Null when no line was saved. */
  total: number | null;
  /** Their moneyline price. Null when none was saved. */
  moneyline: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
}

const WINDOW_SIZE: Partial<Record<MatchupSample, number>> = { l5: 5, l10: 10, l20: 20 };

function price(value: number | undefined): number | null {
  if (value === undefined || value === 0) return null;
  return value;
}

/** A saved game, with a missing line left empty and a non-final score dropped. */
export function toScheduleNight(game: Game): ScheduleNight {
  const final = game.status === "final";
  const markets = game.markets;
  return {
    id: game.id,
    date: game.date,
    startsAt: game.startsAt,
    status: game.status,
    awayId: game.away.team.id,
    homeId: game.home.team.id,
    awayScore: final ? (game.away.score ?? null) : null,
    homeScore: final ? (game.home.score ?? null) : null,
    spreadAway: markets?.spread.away.line ?? null,
    spreadHome: markets?.spread.home.line ?? null,
    total: markets?.total.over.line ?? null,
    moneylineAway: price(markets?.moneyline.away.price),
    moneylineHome: price(markets?.moneyline.home.price),
  };
}

function boxKey(date: string, teamId: string, opponentId: string): string {
  return `${date}|${teamId}|${opponentId}`;
}

/** This club's games, oldest first. A game he is not in is left out. */
export function clubNights(teamId: string, games: readonly ScheduleNight[], boxes: readonly TeamBoxLine[]): TeamNight[] {
  const lines = new Map(boxes.filter((line) => line.teamId === teamId).map((line) => [boxKey(line.date, line.teamId, line.opponentId), line]));
  const nights: TeamNight[] = [];
  for (const game of games) {
    const atHome = game.homeId === teamId;
    const away = game.awayId === teamId;
    if (!atHome && !away) continue;
    const opponentId = atHome ? game.awayId : game.homeId;
    const box = lines.get(boxKey(game.date, teamId, opponentId));
    nights.push({
      id: game.id,
      date: game.date,
      startsAt: game.startsAt,
      status: game.status,
      opponentId,
      atHome,
      score: atHome ? game.homeScore : game.awayScore,
      opponentScore: atHome ? game.awayScore : game.homeScore,
      spread: atHome ? game.spreadHome : game.spreadAway,
      total: game.total,
      moneyline: atHome ? game.moneylineHome : game.moneylineAway,
      pts: box?.pts ?? null,
      reb: box?.reb ?? null,
      ast: box?.ast ?? null,
    });
  }
  return nights.sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt));
}

function finalsOf(nights: readonly TeamNight[], season: SeasonYear): TeamNight[] {
  return nights.filter((night) => night.score !== null && night.opponentScore !== null && seasonOfDate(night.date) === season);
}

/**
 * The games the chart and the log read. Last 5, last 10 and last 20 stay
 * inside this season. Head to head counts both seasons against one opponent.
 * Oldest first.
 */
export function teamSample(nights: readonly TeamNight[], window: MatchupSample, opponentId: string | null): TeamNight[] {
  if (window === "h2h") {
    if (!opponentId) return [];
    return nights
      .filter((night) => night.opponentId === opponentId && night.score !== null && night.opponentScore !== null)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt));
  }
  const season = finalsOf(nights, window === "prior" ? PRIOR_SEASON : DEFAULT_SEASON);
  const size = WINDOW_SIZE[window];
  return size === undefined ? season : season.slice(-size);
}

/**
 * Win, cover, or over. Null when the game is not final, or when Spread or
 * Total has no saved line. A result on the line is a push.
 */
export function teamMark(night: TeamNight, market: TeamResultMarket): TeamMark | null {
  if (night.score === null || night.opponentScore === null) return null;
  if (market === "win") {
    if (night.score === night.opponentScore) return "push";
    return night.score > night.opponentScore ? "hit" : "miss";
  }
  if (market === "spread") {
    if (night.spread === null) return null;
    const margin = night.score - night.opponentScore + night.spread;
    if (margin === 0) return "push";
    return margin > 0 ? "hit" : "miss";
  }
  if (night.total === null) return null;
  const combined = night.score + night.opponentScore;
  if (combined === night.total) return "push";
  return combined > night.total ? "hit" : "miss";
}

/** Hits over decided games. A push is left out. An empty sample has no rate. */
export function teamRate(nights: readonly TeamNight[], market: TeamResultMarket): { hits: number; total: number; rate: number | null } {
  let hits = 0;
  let misses = 0;
  for (const night of nights) {
    const mark = teamMark(night, market);
    if (mark === "hit") hits += 1;
    else if (mark === "miss") misses += 1;
  }
  const total = hits + misses;
  return { hits, total, rate: total > 0 ? hits / total : null };
}

/** The games the chart draws: hits and misses, oldest first. Pushes and missing lines stay off it. */
export function teamChart(nights: readonly TeamNight[], market: TeamResultMarket): TeamNight[] {
  return nights.filter((night) => {
    const mark = teamMark(night, market);
    return mark === "hit" || mark === "miss";
  });
}

/** The log: the same games, newest first, including a push. A game with no line is left out of Spread and Total. */
export function teamLog(nights: readonly TeamNight[], market: TeamResultMarket): TeamNight[] {
  return nights.filter((night) => teamMark(night, market) !== null).reverse();
}

/** This season's current run of wins or losses. No finals means no streak. */
export function teamStreak(nights: readonly TeamNight[]): { side: "W" | "L"; length: number } | null {
  const finals = [...finalsOf(nights, DEFAULT_SEASON)].reverse();
  const first = finals[0];
  if (!first || first.score === null || first.opponentScore === null || first.score === first.opponentScore) return null;
  const side = first.score > first.opponentScore ? "W" : "L";
  let length = 0;
  for (const night of finals) {
    if (night.score === null || night.opponentScore === null || night.score === night.opponentScore) break;
    const next = night.score > night.opponentScore ? "W" : "L";
    if (next !== side) break;
    length += 1;
  }
  return { side, length };
}
