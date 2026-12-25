import type { Game, League, SlateDate, Team, TeamProfile } from "@/data/types";
import { getCbbClubBoxes, getCbbPolls, getClubRecords, getLeague, getRealGames, getRealSlateDates, getRealTeamProfiles, getTeamBoxLines } from "@/data/repository";
import type { DatedGame } from "@/lib/search/destination";
import { PRIOR_SEASON, seasonFromQuery } from "@/lib/season";
import type { ClubRecord } from "@/lib/slateTeams";
import { collegeTeamBoxLines, collegeTeamResearch, type CollegeTeamView } from "@/lib/research/studio/collegeTeam";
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
  /** College box figures, last five, Top 25 and venue splits. Null on the NBA. */
  college: CollegeTeamView | null;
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

function abbrOf(games: readonly Game[]): Record<string, string> {
  const abbr: Record<string, string> = {};
  for (const game of games) {
    abbr[game.away.team.id] = game.away.team.abbr;
    abbr[game.home.team.id] = game.home.team.abbr;
  }
  return abbr;
}

function datedOf(games: readonly Game[]): DatedGame[] {
  return games.map((game) => ({ id: game.id, date: game.date, startsAt: game.startsAt, awayId: game.away.team.id, homeId: game.home.team.id }));
}

async function loadCollegeTeam(league: League, teamId: string, seasonQuery: unknown): Promise<StudioTeamData | null> {
  const season = seasonFromQuery(seasonQuery);
  const [dates, games, records] = await Promise.all([getRealSlateDates(league.id, season), getRealGames(league.id, season), getClubRecords(league.id)]);
  const team = teamOnSlate(teamId, games);
  if (!team) return null;
  const [club, polls] = await Promise.all([getCbbClubBoxes(team.id), getCbbPolls()]);
  const logs = club?.logs ?? null;
  const boxes = collegeTeamBoxLines(team, games, logs);
  const abbr = abbrOf(games);
  const nights = clubNights(team.id, games.map(toScheduleNight), boxes);
  return {
    league,
    team,
    record: records.find((row) => row.id === team.id) ?? null,
    dates,
    dated: datedOf(games),
    nights,
    profile: null,
    abbr,
    college: collegeTeamResearch({ team, schedule: games, logs, polls, nights, abbr }),
  };
}

/**
 * Both saved seasons for one club. `?season=2025` is ignored, as on every
 * other page: the slate, the record and the ranks stay on 2026-27.
 * An unknown club returns null. College reads that club's box file and the polls.
 */
export async function loadStudioTeam(leagueId: string, teamQuery: unknown, seasonQuery: unknown): Promise<StudioTeamData | null> {
  const teamId = one(teamQuery)?.toLowerCase();
  if (!teamId) return null;
  const league = await getLeague(leagueId);
  if (!league) return null;
  if (league.id === "cbb") return loadCollegeTeam(league, teamId, seasonQuery);
  const season = seasonFromQuery(seasonQuery);
  const [dates, games, prior, profiles, records, boxes, priorBoxes] = await Promise.all([
    getRealSlateDates(leagueId, season),
    getRealGames(leagueId, season),
    getRealGames(leagueId, PRIOR_SEASON),
    getRealTeamProfiles(leagueId),
    getClubRecords(leagueId),
    getTeamBoxLines(leagueId, season),
    getTeamBoxLines(leagueId, PRIOR_SEASON),
  ]);
  const team = teamOnSlate(teamId, games) ?? teamOnSlate(teamId, prior);
  if (!team) return null;
  return {
    league,
    team,
    record: records.find((row) => row.id === team.id) ?? null,
    dates,
    dated: datedOf(games),
    nights: clubNights(team.id, [...games, ...prior].map(toScheduleNight), [...boxes, ...priorBoxes]),
    profile: profiles.get(team.abbr) ?? null,
    abbr: abbrOf([...games, ...prior]),
    college: null,
  };
}
