import type { Game, League, SlateDate, Team, TeamProfile } from "@/data/types";
import { getClubRecords, getLeague, getRealGames, getRealSlateDates, getRealTeamProfiles, getTeamBoxLines } from "@/data/repository";
import type { DatedGame } from "@/lib/search/destination";
import { PRIOR_SEASON, seasonFromQuery } from "@/lib/season";
import type { ClubRecord } from "@/lib/slateTeams";
import { clubNights, toScheduleNight, type TeamNight } from "@/lib/research/team/teamLog";

/** What the team page and its stand-outs both read. */
export interface StudioTeamData {
  league: League;
  team: Team;
  record: ClubRecord | null;
  dates: SlateDate[];
  /** This season's games, for the next-game row. Last season stays off the slate. */
  dated: DatedGame[];
  nights: TeamNight[];
  profile: TeamProfile | null;
  abbr: Record<string, string>;
}

function one(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function teamOnSlate(teamId: string, games: readonly Game[]): Team | null {
  for (const game of games) {
    if (game.away.team.id === teamId) return game.away.team;
    if (game.home.team.id === teamId) return game.home.team;
  }
  return null;
}

/**
 * Both saved seasons for one club. `?season=2025` is ignored, as on every
 * other page: the slate, the record and the ranks stay on 2026-27.
 * An unknown club returns null.
 */
export async function loadStudioTeam(leagueId: string, teamQuery: unknown, seasonQuery: unknown): Promise<StudioTeamData | null> {
  const teamId = one(teamQuery)?.toLowerCase();
  if (!teamId) return null;
  const season = seasonFromQuery(seasonQuery);
  const [league, dates, games, prior, profiles, records, boxes, priorBoxes] = await Promise.all([
    getLeague(leagueId),
    getRealSlateDates(leagueId, season),
    getRealGames(leagueId, season),
    getRealGames(leagueId, PRIOR_SEASON),
    getRealTeamProfiles(leagueId, season),
    getClubRecords(leagueId, season),
    getTeamBoxLines(leagueId, season),
    getTeamBoxLines(leagueId, PRIOR_SEASON),
  ]);
  if (!league) return null;
  const team = teamOnSlate(teamId, games) ?? teamOnSlate(teamId, prior);
  if (!team) return null;
  const abbr: Record<string, string> = {};
  for (const game of [...games, ...prior]) {
    abbr[game.away.team.id] = game.away.team.abbr;
    abbr[game.home.team.id] = game.home.team.abbr;
  }
  return {
    league,
    team,
    record: records.find((row) => row.id === team.id) ?? null,
    dates,
    dated: games.map((game) => ({ id: game.id, date: game.date, startsAt: game.startsAt, awayId: game.away.team.id, homeId: game.home.team.id })),
    nights: clubNights(team.id, [...games, ...prior].map(toScheduleNight), [...boxes, ...priorBoxes]),
    profile: profiles.get(team.abbr) ?? null,
    abbr,
  };
}
