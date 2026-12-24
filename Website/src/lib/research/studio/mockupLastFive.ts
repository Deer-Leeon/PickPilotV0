import type { Game, Team } from "@/data/types";
import { DEFAULT_SEASON, seasonOfDate } from "@/lib/season";
import { clubNights, teamMark, teamRate, toScheduleNight, type TeamMark, type TeamNight } from "@/lib/research/team/teamLog";

/** One finished game on a club's last five, newest first. */
export interface MockupLastFiveGame {
  id: string;
  date: string;
  opponentId: string;
  opponentAbbr: string;
  opponentLogoKey: string | null;
  atHome: boolean;
  score: number;
  opponentScore: number;
  /** Null for a tie. */
  result: "win" | "loss" | null;
  /** This club's spread. Null when no line was saved. */
  spread: number | null;
  /** Cover, miss, or push. Null when the spread was not saved. */
  mark: TeamMark | null;
}

/** One club's finished games before the matchup. */
export interface MockupLastFiveClub {
  team: Team;
  /** AP rank before tip. Omitted or null when the club is unranked or the gallery is NBA. */
  rank?: number | null;
  games: MockupLastFiveGame[];
  /** Covers and misses. A push is left out. Null when nothing was decided. */
  record: { hits: number; misses: number } | null;
}

/**
 * Both clubs' last five for one of the five players.
 * Both sides are null when the club has no saved game.
 */
export interface MockupLastFive {
  playerId: string;
  away: MockupLastFiveClub | null;
  home: MockupLastFiveClub | null;
  /** Which side is his club. Null when there is no saved game. */
  side: "away" | "home" | null;
  gameDate: string | null;
}

const LAST_FIVE = 5;

/** Eight finished games cover every date in the eight-day Odds window. */
export const LAST_EIGHT_GAMES = 8;

/**
 * Up to `count` finished games of this season that tipped before the matchup.
 * The matchup itself, a later game, and a game with no score stay out.
 * An earlier meeting of the same two clubs stays in: those games share an id.
 * Newest first.
 */
export function lastFiveBefore(
  nights: readonly TeamNight[],
  before: { id: string; date: string; startsAt: string },
  count = LAST_FIVE,
): TeamNight[] {
  const earlier = nights.filter((night) => {
    if (night.id === before.id && night.startsAt === before.startsAt) return false;
    if (night.score === null || night.opponentScore === null) return false;
    if (seasonOfDate(night.date) !== DEFAULT_SEASON) return false;
    return night.date < before.date || (night.date === before.date && night.startsAt < before.startsAt);
  });
  return earlier.slice(-count).reverse();
}

/** The cover record of those games. A push and a missing line leave the record. */
export function coverRecord(nights: readonly TeamNight[]): { hits: number; misses: number } | null {
  const rate = teamRate(nights, "spread");
  if (rate.total === 0) return null;
  return { hits: rate.hits, misses: rate.total - rate.hits };
}

/** Wins and losses in those games. A tie stays out. Null when nothing was decided. */
export function winRecord(games: readonly Pick<MockupLastFiveGame, "result">[]): { wins: number; losses: number } | null {
  let wins = 0;
  let losses = 0;
  for (const game of games) {
    if (game.result === "win") wins += 1;
    else if (game.result === "loss") losses += 1;
  }
  if (wins + losses === 0) return null;
  return { wins, losses };
}

function resultOf(mark: TeamMark | null): MockupLastFiveGame["result"] {
  if (mark === "hit") return "win";
  if (mark === "miss") return "loss";
  return null;
}

/** One club's rows, with the opponent's abbreviation, the result, and the cover mark. */
export function lastFiveClub(
  team: Team,
  nights: readonly TeamNight[],
  before: { id: string; date: string; startsAt: string },
  abbr: Readonly<Record<string, string>>,
  logos: Readonly<Record<string, string | null>> = {},
  count = LAST_FIVE,
): MockupLastFiveClub {
  const games = lastFiveBefore(nights, before, count);
  return {
    team,
    games: games.map((night) => ({
      id: night.id,
      date: night.date,
      opponentId: night.opponentId,
      opponentAbbr: abbr[night.opponentId] ?? night.opponentId.toUpperCase(),
      opponentLogoKey: logos[night.opponentId] ?? null,
      atHome: night.atHome,
      score: night.score!,
      opponentScore: night.opponentScore!,
      result: resultOf(teamMark(night, "win")),
      spread: night.spread,
      mark: teamMark(night, "spread"),
    })),
    record: coverRecord(games),
  };
}

/** Both clubs' finished games before this matchup. Later games stay out. Default is five. */
export function lastFiveMatchup(game: Game, schedule: readonly Game[], count = LAST_FIVE): { away: MockupLastFiveClub; home: MockupLastFiveClub } {
  const nights = schedule.map(toScheduleNight);
  const abbr: Record<string, string> = {};
  const logos: Record<string, string | null> = {};
  for (const row of schedule) {
    abbr[row.away.team.id] = row.away.team.abbr;
    abbr[row.home.team.id] = row.home.team.abbr;
    logos[row.away.team.id] = row.away.team.logoKey;
    logos[row.home.team.id] = row.home.team.logoKey;
  }
  const before = { id: game.id, date: game.date, startsAt: game.startsAt };
  const ranked = (club: MockupLastFiveClub, rank: number | undefined): MockupLastFiveClub => (rank != null ? { ...club, rank } : club);
  return {
    away: ranked(lastFiveClub(game.away.team, clubNights(game.away.team.id, nights, []), before, abbr, logos, count), game.away.rank),
    home: ranked(lastFiveClub(game.home.team, clubNights(game.home.team.id, nights, []), before, abbr, logos, count), game.home.rank),
  };
}
