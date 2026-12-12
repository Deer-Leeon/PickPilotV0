import type { ShellGame, SlateDate, Team } from "@/data/types";
import { groupSlateDates, type SlateGroup } from "./slateGroups";

/** Clubs that play in the season, each once, in city order. */
export function seasonTeams(games: readonly ShellGame[]): Team[] {
  const byId = new Map<string, Team>();
  for (const game of games) {
    byId.set(game.away.team.id, game.away.team);
    byId.set(game.home.team.id, game.home.team);
  }
  return [...byId.values()].sort((a, b) => a.city.localeCompare(b.city) || a.nickname.localeCompare(b.nickname));
}

/** Wins and losses from the finals of one season. The date menu sorts by these and never shows them. */
export interface ClubRecord {
  id: string;
  wins: number;
  losses: number;
}

interface DecidedSide {
  id: string;
  score: number | null;
}

/**
 * Wins and losses from finals. A tie, or a final with no score, is not a result.
 * A season still being played only has the finals so far.
 */
export function clubRecords(games: readonly { status: string; away: DecidedSide; home: DecidedSide }[]): ClubRecord[] {
  const tally = new Map<string, { wins: number; losses: number }>();
  for (const game of games) {
    if (game.status !== "final" || game.away.score == null || game.home.score == null || game.away.score === game.home.score) continue;
    const awayWon = game.away.score > game.home.score;
    const add = (id: string, won: boolean) => {
      const current = tally.get(id) ?? { wins: 0, losses: 0 };
      tally.set(id, won ? { wins: current.wins + 1, losses: current.losses } : { wins: current.wins, losses: current.losses + 1 });
    };
    add(game.away.id, awayWon);
    add(game.home.id, !awayWon);
  }
  return [...tally.entries()].map(([id, record]) => ({ id, ...record }));
}

/** Best record first. A club with no result yet goes last. Equal rates fall back to city. */
export function teamsByRecord(teams: readonly Team[], records: readonly ClubRecord[]): Team[] {
  const byId = new Map(records.map((record) => [record.id, record]));
  const rate = (team: Team) => {
    const record = byId.get(team.id);
    const played = (record?.wins ?? 0) + (record?.losses ?? 0);
    return played === 0 ? -1 : record!.wins / played;
  };
  return [...teams].sort((a, b) => rate(b) - rate(a) || a.city.localeCompare(b.city) || a.nickname.localeCompare(b.nickname));
}

/** One night's games, earliest tip first. A night with none is an empty list. */
export function gamesOnNight<T extends { id: string; date: string; startsAt: string }>(games: readonly T[], date: string): T[] {
  return games.filter((game) => game.date === date).sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
}

/** Clubs whose name, city or abbreviation contains the query. An empty query matches nothing. */
export function teamsMatching(teams: readonly Team[], query: string): Team[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return teams.filter((team) =>
    [team.abbr, team.city, team.nickname, team.fullName].some((part) => part.toLowerCase().includes(needle)),
  );
}

/**
 * Nights any of the chosen clubs play. The clubs on a night stay in the order
 * they were picked. A night none of them play is left out.
 */
export function teamNights(games: readonly ShellGame[], teamIds: readonly string[]): Map<string, Team[]> {
  if (teamIds.length === 0) return new Map();
  const byId = new Map<string, Team>();
  for (const game of games) {
    for (const team of [game.away.team, game.home.team]) {
      if (teamIds.includes(team.id)) byId.set(team.id, team);
    }
  }
  const order = teamIds.flatMap((id) => {
    const team = byId.get(id);
    return team ? [team] : [];
  });
  const played = new Map<string, Set<string>>();
  for (const game of games) {
    const ids = played.get(game.date) ?? new Set<string>();
    for (const team of [game.away.team, game.home.team]) {
      if (byId.has(team.id)) ids.add(team.id);
    }
    if (ids.size > 0) played.set(game.date, ids);
  }
  const nights = new Map<string, Team[]>();
  for (const [date, ids] of played) {
    const list = order.filter((team) => ids.has(team.id));
    if (list.length > 0) nights.set(date, list);
  }
  return nights;
}

/**
 * Groups with nights the chosen clubs do not play removed. Phases stay as they
 * were classified. No clubs means every group, unchanged.
 */
export function groupsWithTeams(groups: readonly SlateGroup[], games: readonly ShellGame[], teamIds: readonly string[]): SlateGroup[] {
  if (teamIds.length === 0) return [...groups];
  const nights = teamNights(games, teamIds);
  return groups.flatMap((group) => {
    const kept = group.dates.filter((entry) => nights.has(entry.date));
    return kept.length > 0 ? [{ ...group, dates: kept }] : [];
  });
}

/** The date menu's groups for the full season, then narrowed to the chosen clubs. */
export function slateGroupsForTeams(dates: readonly SlateDate[], games: readonly ShellGame[], teamIds: readonly string[]): SlateGroup[] {
  return groupsWithTeams(groupSlateDates(dates), games, teamIds);
}
