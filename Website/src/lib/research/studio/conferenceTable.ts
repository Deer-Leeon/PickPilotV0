import type { Game, Team } from "@/data/types";
import { streakOf, type Streak } from "@/lib/research/streak";
import { compareStanding, finalsBefore } from "./mockupStandings";

/** One club in a conference table. A club with no finals before the game has every figure null. */
export interface ConferenceRow {
  team: Team;
  rank: number | null;
  wins: number | null;
  losses: number | null;
  pct: number | null;
  /** Games behind the conference leader. Null for a club that has not played. */
  gamesBehind: number | null;
  streak: Streak | null;
  /** One of the two clubs in the game. */
  inGame: boolean;
  /** AP rank before tip. Null when the club was unranked or the rank is unknown. */
  apRank?: number | null;
}

export interface ConferenceTable {
  conference: string;
  rows: ConferenceRow[];
}

/**
 * The whole conference for each club in the game, from finals that tipped
 * before it: away club's conference first, one table when both share it.
 * Ranked as `standingsBeforeMatchup` ranks, so the two always agree.
 * A Neutral final counts in the record.
 */
export function conferenceTables(
  game: Game,
  schedule: readonly Game[],
  conferenceByAbbr: Readonly<Record<string, string>>,
  apRankByAbbr: Readonly<Record<string, number | null>> = {},
): ConferenceTable[] {
  const teams = new Map<string, Team>();
  for (const row of schedule) {
    teams.set(row.away.team.abbr, row.away.team);
    teams.set(row.home.team.abbr, row.home.team);
  }

  const results = new Map<string, ("W" | "L")[]>();
  for (const row of finalsBefore(game, schedule)) {
    const awayWon = row.away.score! > row.home.score!;
    results.set(row.away.team.abbr, [...(results.get(row.away.team.abbr) ?? []), awayWon ? "W" : "L"]);
    results.set(row.home.team.abbr, [...(results.get(row.home.team.abbr) ?? []), awayWon ? "L" : "W"]);
  }

  const inGame = new Set([game.away.team.abbr, game.home.team.abbr]);
  const conferences = [conferenceByAbbr[game.away.team.abbr], conferenceByAbbr[game.home.team.abbr]].filter(
    (conference, index, list): conference is string => conference !== undefined && list.indexOf(conference) === index,
  );

  return conferences.map((conference) => {
    const clubs = [...teams.values()]
      .filter((team) => conferenceByAbbr[team.abbr] === conference)
      .map((team) => {
        const list = results.get(team.abbr) ?? [];
        const wins = list.filter((result) => result === "W").length;
        return { team, abbr: team.abbr, wins, losses: list.length - wins, newestFirst: [...list].reverse() };
      });
    const played = clubs.filter((club) => club.wins + club.losses > 0).sort(compareStanding);
    const unplayed = clubs.filter((club) => club.wins + club.losses === 0).sort((a, b) => a.abbr.localeCompare(b.abbr));
    const leader = played[0];
    const rows: ConferenceRow[] = [
      ...played.map((club, index) => ({
        team: club.team,
        rank: index + 1,
        wins: club.wins,
        losses: club.losses,
        pct: club.wins / (club.wins + club.losses),
        gamesBehind: leader ? (leader.wins - club.wins + (club.losses - leader.losses)) / 2 : null,
        streak: streakOf(club.newestFirst),
        inGame: inGame.has(club.abbr),
        ...(apRankByAbbr[club.abbr] != null ? { apRank: apRankByAbbr[club.abbr] } : {}),
      })),
      ...unplayed.map((club) => ({
        team: club.team,
        rank: null,
        wins: null,
        losses: null,
        pct: null,
        gamesBehind: null,
        streak: null,
        inGame: inGame.has(club.abbr),
        ...(apRankByAbbr[club.abbr] != null ? { apRank: apRankByAbbr[club.abbr] } : {}),
      })),
    ];
    return { conference, rows };
  });
}
