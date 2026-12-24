import type { Game, Team, TeamRecord } from "@/data/types";
import { formatOrdinal, formatRecord } from "@/lib/format";
import type { ConferenceTable } from "./conferenceTable";

/** One club's conference rank, record, home, and road. A missing figure stays null. */
export interface MockupStandingClub {
  team: Team;
  /** AP rank before tip. Omitted or null when the club is unranked or the gallery is NBA. */
  rank?: number | null;
  conference: string | null;
  conferenceRank: number | null;
  record: TeamRecord | null;
  home: TeamRecord | null;
  road: TeamRecord | null;
}

/**
 * Both clubs' standings for one of the five players.
 * Both sides are null when the club has no saved game.
 */
export interface MockupStandings {
  playerId: string;
  away: MockupStandingClub | null;
  home: MockupStandingClub | null;
  /** Which side is his club. Null when there is no saved game. */
  side: "away" | "home" | null;
  gameDate: string | null;
  /** The whole conference of each club in the game. Empty with no saved game, and for college. */
  tables: ConferenceTable[];
}

/** "3rd East" or "1st Big Ten". Null when the rank or the conference was not saved. */
export function conferencePlace(rank: number | null, conference: string | null): string | null {
  if (rank === null || conference === null) return null;
  const place = formatOrdinal(rank);
  return place ? `${place} ${conference}` : null;
}

/** A saved wins-losses pair. Either side missing leaves the record out. */
export function standingRecord(wins: number | null, losses: number | null): TeamRecord | null {
  if (wins === null || losses === null) return null;
  return { wins, losses };
}

/**
 * "12th East · Home 3-7 · Road 4-7". Omits any missing part.
 * Null when the rank, home, and road are all unknown. The season record stays off this line.
 */
export function standingNote(club: {
  conference: string | null;
  conferenceRank: number | null;
  home: TeamRecord | null;
  road: TeamRecord | null;
}): string | null {
  const parts: string[] = [];
  const place = conferencePlace(club.conferenceRank, club.conference);
  if (place) parts.push(place);
  if (club.home) parts.push(`Home ${formatRecord(club.home)}`);
  if (club.road) parts.push(`Road ${formatRecord(club.road)}`);
  return parts.length === 0 ? null : parts.join(" · ");
}

interface Tally {
  wins: number;
  losses: number;
  homeWins: number;
  homeLosses: number;
  roadWins: number;
  roadLosses: number;
}

function emptyTally(): Tally {
  return { wins: 0, losses: 0, homeWins: 0, homeLosses: 0, roadWins: 0, roadLosses: 0 };
}

function tippedBefore(game: Game, before: Game): boolean {
  if (game.date < before.date) return true;
  return game.date === before.date && game.startsAt < before.startsAt;
}

/** Finals with both scores and a winner that tipped before this game, oldest first. */
export function finalsBefore(game: Game, schedule: readonly Game[]): Game[] {
  return schedule
    .filter(
      (row) =>
        row.status === "final" &&
        typeof row.away.score === "number" &&
        typeof row.home.score === "number" &&
        row.away.score !== row.home.score &&
        tippedBefore(row, game),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt));
}

/** Conference order: higher winning percentage, then more wins, then abbreviation. Both clubs have played. */
export function compareStanding(a: { abbr: string; wins: number; losses: number }, b: { abbr: string; wins: number; losses: number }): number {
  const aPct = a.wins / (a.wins + a.losses);
  const bPct = b.wins / (b.wins + b.losses);
  return bPct - aPct || b.wins - a.wins || a.abbr.localeCompare(b.abbr);
}

function clubFromTally(
  team: Team,
  tally: Tally | undefined,
  conference: string | null,
  rank: number | null,
  apRank: number | undefined,
): MockupStandingClub {
  const ranked = apRank != null ? { rank: apRank } : {};
  if (!tally || tally.wins + tally.losses === 0) {
    return { team, conference, conferenceRank: null, record: null, home: null, road: null, ...ranked };
  }
  return {
    team,
    conference,
    conferenceRank: rank,
    record: { wins: tally.wins, losses: tally.losses },
    home: tally.homeWins + tally.homeLosses === 0 ? null : { wins: tally.homeWins, losses: tally.homeLosses },
    road: tally.roadWins + tally.roadLosses === 0 ? null : { wins: tally.roadWins, losses: tally.roadLosses },
    ...ranked,
  };
}

/** Each club's conference from the season games already loaded. A club with no conference stays out. */
export function conferencesFromGames(games: readonly Game[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const game of games) {
    if (game.away.team.conference) map[game.away.team.abbr] = game.away.team.conference;
    if (game.home.team.conference) map[game.home.team.abbr] = game.home.team.conference;
  }
  return map;
}

/**
 * Both clubs' standings from finals that tipped before this matchup.
 * The matchup itself and later games stay out. A club with no finished game
 * has no record. Conference rank is among clubs in that conference that have played.
 * A Neutral final counts in the record and stays out of Home and Road.
 */
export function standingsBeforeMatchup(
  game: Game,
  schedule: readonly Game[],
  conferenceByAbbr: Readonly<Record<string, string>>,
): { away: MockupStandingClub; home: MockupStandingClub } {
  const tallies = new Map<string, Tally>();
  for (const row of finalsBefore(game, schedule)) {
    const awayWon = row.away.score! > row.home.score!;
    const away = tallies.get(row.away.team.abbr) ?? emptyTally();
    const home = tallies.get(row.home.team.abbr) ?? emptyTally();
    const venue = row.neutral !== true;
    if (awayWon) {
      away.wins += 1;
      if (venue) away.roadWins += 1;
      home.losses += 1;
      if (venue) home.homeLosses += 1;
    } else {
      home.wins += 1;
      if (venue) home.homeWins += 1;
      away.losses += 1;
      if (venue) away.roadLosses += 1;
    }
    tallies.set(row.away.team.abbr, away);
    tallies.set(row.home.team.abbr, home);
  }

  const ranks = new Map<string, number>();
  const conferences = [...new Set(Object.values(conferenceByAbbr))];
  for (const conference of conferences) {
    const group = [...tallies.entries()]
      .filter(([abbr, tally]) => conferenceByAbbr[abbr] === conference && tally.wins + tally.losses > 0)
      .map(([abbr, tally]) => ({ abbr, wins: tally.wins, losses: tally.losses }))
      .sort(compareStanding);
    group.forEach(({ abbr }, index) => ranks.set(abbr, index + 1));
  }

  return {
    away: clubFromTally(
      game.away.team,
      tallies.get(game.away.team.abbr),
      conferenceByAbbr[game.away.team.abbr] ?? null,
      ranks.get(game.away.team.abbr) ?? null,
      game.away.rank,
    ),
    home: clubFromTally(
      game.home.team,
      tallies.get(game.home.team.abbr),
      conferenceByAbbr[game.home.team.abbr] ?? null,
      ranks.get(game.home.team.abbr) ?? null,
      game.home.rank,
    ),
  };
}
