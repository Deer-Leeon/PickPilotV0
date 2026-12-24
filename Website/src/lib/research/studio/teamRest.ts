import type { Game, Team } from "@/data/types";
import { seasonOfDate } from "@/lib/season";
import { dayNumber, shiftDay } from "@/lib/slateDate";

/** Days before the game that the load strip covers. */
export const REST_WINDOW = 8;

/** Segments in the battery. Three days off or more fills it. */
export const BATTERY_CELLS = 4;

export type RestTone = "good" | "warn" | "bad";

/** One day of the strip before the game. */
export interface RestDay {
  date: string;
  played: boolean;
  /** The club they played that day. Null on a day off. */
  opponent: { abbr: string; logoKey: string | null } | null;
}

/** One club on the Health drawing. */
export interface MockupRestClub {
  team: Team;
  /** AP rank before tip. Omitted or null when the club is unranked or the gallery is NBA. */
  rank?: number | null;
  /** Full days off before the game. 0 is a back-to-back. Null when the club has no earlier game this season. */
  restDays: number | null;
  /** Finals in the strip. Null when there is no game to count back from. */
  recent: number | null;
  /** The REST_WINDOW days before the game, oldest first. Empty when there is no game. */
  window: readonly RestDay[];
}

/** One of the five players, his club, and the other club in the game rest is counted for. */
export interface MockupRest {
  playerId: string;
  club: MockupRestClub;
  /** Null when the club has no saved game. */
  opponent: MockupRestClub | null;
  /** The date of that game. Null when there is no saved game. */
  gameDate: string | null;
}

/** Dates of the club's finals in the same season, before the game. */
export function finalsBefore(teamId: string, gameDate: string, games: readonly Game[]): string[] {
  const season = seasonOfDate(gameDate);
  return games
    .filter(
      (game) =>
        game.status === "final" &&
        game.date < gameDate &&
        seasonOfDate(game.date) === season &&
        (game.away.team.id === teamId || game.home.team.id === teamId),
    )
    .map((game) => game.date);
}

/** Full days off between the latest of `played` and the game. Null when there is none. */
export function restDays(gameDate: string, played: readonly string[]): number | null {
  const earlier = played.filter((date) => date < gameDate);
  if (earlier.length === 0) return null;
  const last = earlier.reduce((latest, date) => (date > latest ? date : latest));
  return dayNumber(gameDate) - dayNumber(last) - 1;
}

/** The REST_WINDOW days before the game, oldest first, each marked when the club played. */
export function restWindow(
  gameDate: string,
  played: readonly string[],
  opponents: Readonly<Record<string, { abbr: string; logoKey: string | null }>> = {},
): RestDay[] {
  const dates = new Set(played);
  return Array.from({ length: REST_WINDOW }, (_, index) => {
    const date = shiftDay(gameDate, index - REST_WINDOW);
    const playedDay = dates.has(date);
    return { date, played: playedDay, opponent: playedDay ? (opponents[date] ?? null) : null };
  });
}

/** Lit battery segments: one for a back-to-back, one more per day off, full from three days. */
export function restCharge(rest: number | null): number | null {
  if (rest === null) return null;
  return Math.min(rest, BATTERY_CELLS - 1) + 1;
}

export function restTone(rest: number): RestTone {
  if (rest === 0) return "bad";
  if (rest === 1) return "warn";
  return "good";
}

/** "Back-to-back", "1 day rest", "2 days rest". */
export function formatRest(rest: number): string {
  if (rest === 0) return "Back-to-back";
  return `${rest} ${rest === 1 ? "day" : "days"} rest`;
}

/** "no games", "1 game", "2 games". */
export function formatRecentGames(count: number): string {
  if (count === 0) return "no games";
  return `${count} ${count === 1 ? "game" : "games"}`;
}

/** "the Spurs are on a back-to-back", "the Celtics have 2 days of rest". A school takes no article and a singular verb: "Gonzaga has 6 days of rest". */
export function restClause(nickname: string, rest: number, school = false): string {
  const club = school ? nickname : `the ${nickname}`;
  if (rest === 0) return `${club} ${school ? "is" : "are"} on a back-to-back`;
  return `${club} ${school ? "has" : "have"} ${rest} ${rest === 1 ? "day" : "days"} of rest`;
}

/** The one line under a club's battery. Null when there is no game to count back from. */
export function restSentence(club: MockupRestClub): string | null {
  if (club.recent === null) return null;
  if (club.restDays === null) return "First game of the season.";
  const load = `${formatRecentGames(club.recent)} in the last ${REST_WINDOW} days`;
  if (club.restDays === 0) return `Second night of a back-to-back, with ${load}.`;
  const days = `${club.restDays} ${club.restDays === 1 ? "day" : "days"}`;
  return `Coming off ${days} of rest, with ${load}.`;
}

/** How many more days off the first club has. Null when either figure is missing. */
export function restEdge(club: number | null, other: number | null): number | null {
  if (club === null || other === null) return null;
  return club - other;
}

/**
 * "The San Antonio Spurs have 1 more day of rest than the Boston Celtics."
 * Full names, since a college nickname is the school. Null when either club's rest is unknown.
 */
export function restEdgeSentence(club: MockupRestClub, other: MockupRestClub): string | null {
  const edge = restEdge(club.restDays, other.restDays);
  if (edge === null) return null;
  if (edge === 0) return "Both clubs have the same rest.";
  const [ahead, behind] = edge > 0 ? [club, other] : [other, club];
  const days = Math.abs(edge);
  return `The ${ahead.team.fullName} have ${days} more ${days === 1 ? "day" : "days"} of rest than the ${behind.team.fullName}.`;
}

/** The opponent on each of the club's earlier finals, keyed by date. A later tip that day wins. */
function opponentsBefore(teamId: string, gameDate: string, games: readonly Game[]): Record<string, { abbr: string; logoKey: string | null }> {
  const season = seasonOfDate(gameDate);
  const found: Record<string, { abbr: string; logoKey: string | null; startsAt: string }> = {};
  for (const game of games) {
    if (game.status !== "final" || game.date >= gameDate || seasonOfDate(game.date) !== season) continue;
    const opponent = game.away.team.id === teamId ? game.home.team : game.home.team.id === teamId ? game.away.team : null;
    if (!opponent) continue;
    const previous = found[game.date];
    if (previous && previous.startsAt > game.startsAt) continue;
    found[game.date] = { abbr: opponent.abbr, logoKey: opponent.logoKey, startsAt: game.startsAt };
  }
  return Object.fromEntries(Object.entries(found).map(([date, row]) => [date, { abbr: row.abbr, logoKey: row.logoKey }]));
}

/** Rest, the strip, and its count for one club before a game on `gameDate`. */
export function restClub(team: Team, gameDate: string | null, games: readonly Game[]): MockupRestClub {
  if (gameDate === null) return { team, restDays: null, recent: null, window: [] };
  const played = finalsBefore(team.id, gameDate, games);
  const window = restWindow(gameDate, played, opponentsBefore(team.id, gameDate, games));
  return {
    team,
    restDays: restDays(gameDate, played),
    recent: window.filter((day) => day.played).length,
    window,
  };
}

/** Both clubs' rest before `game`, away then home, as Matchup shows it. */
export function restMatchup(game: Game, games: readonly Game[]): { away: MockupRestClub; home: MockupRestClub } {
  const ranked = (club: MockupRestClub, rank: number | undefined): MockupRestClub => (rank != null ? { ...club, rank } : club);
  return {
    away: ranked(restClub(game.away.team, game.date, games), game.away.rank),
    home: ranked(restClub(game.home.team, game.date, games), game.home.rank),
  };
}

/** Both clubs' rest before `game`, the matchup the other tabs use. */
export function mockupRestFor(playerId: string, team: Team, game: Game | null, games: readonly Game[]): MockupRest {
  if (!game) return { playerId, club: restClub(team, null, games), opponent: null, gameDate: null };
  const other = game.away.team.id === team.id ? game.home.team : game.away.team;
  return {
    playerId,
    club: restClub(team, game.date, games),
    opponent: restClub(other, game.date, games),
    gameDate: game.date,
  };
}
