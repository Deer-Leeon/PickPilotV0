import type { Game, League, SlateDate, Team } from "@/data/types";
import type { PlayerResearch } from "@/data/types";
import type { CollegeProp } from "@/data/types";
import { getCbbClubBoxes, getCbbNightProps, getLeague, getPlayersSlate, getRealGames, getSearchIndex } from "@/data/repository";
import { collegePlayerResearch } from "@/lib/research/studio/collegePlayerResearch";
import {
  collegeBoxedTeams,
  collegeDefaultGame,
  collegeDefaultPlayer,
  collegeFindPlayer,
  collegeGameRoster,
  collegePlayerLog,
  type CollegePlayerBox,
  type CollegePlayerLogGame,
  type CollegeRosterPlayer,
} from "@/lib/research/studio/collegePlayers";
import { gameForTeam, type DatedGame } from "@/lib/search/destination";
import { seasonFromQuery } from "@/lib/season";

export interface CollegePlayersQuery {
  date?: string | string[];
  game?: string | string[];
  player?: string | string[];
  season?: string | string[];
}

/** What the college Players page and its stand-outs both read. */
export interface CollegePlayersData {
  league: League;
  dates: SlateDate[];
  date: string;
  today: string;
  requestedDate: string | undefined;
  night: Game[];
  game: Game | null;
  defaultGameId: string | null;
  roster: { away: CollegeRosterPlayer[]; home: CollegeRosterPlayer[] };
  player: CollegeRosterPlayer | null;
  team: Team | null;
  opponent: Team | null;
  log: CollegePlayerLogGame[];
  props: CollegeProp[];
  research: PlayerResearch | null;
}

function one(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function datedOf(games: readonly Game[]): DatedGame[] {
  return games.map((game) => ({ id: game.id, date: game.date, startsAt: game.startsAt, awayId: game.away.team.id, homeId: game.home.team.id }));
}

function gameOnNight(night: readonly Game[], gameId: string | undefined): Game | null {
  if (!gameId) return null;
  return night.find((game) => game.id === gameId) ?? null;
}

function gameForClub(night: readonly Game[], teamId: string): Game | null {
  return night.find((game) => game.away.team.id === teamId || game.home.team.id === teamId) ?? null;
}

function opponentOf(game: Game, team: Team): Team {
  return game.away.team.id === team.id ? game.home.team : game.away.team;
}

async function clubLogs(teamId: string): Promise<CollegePlayerBox[] | null> {
  const file = await getCbbClubBoxes(teamId);
  return file?.logs ?? null;
}

/**
 * The college Players night: the selected game's two club boxes, the roster
 * from those boxes, and one player's log. An unknown named player returns null.
 */
export async function loadCollegePlayers(leagueId: string, query: CollegePlayersQuery): Promise<CollegePlayersData | null> {
  const league = await getLeague(leagueId);
  if (!league || league.id !== "cbb") return null;
  const season = seasonFromQuery(query.season);
  const namedPlayer = one(query.player) ?? null;
  const namedGame = one(query.game);
  const [{ dates, date, today, requestedDate }, games, search] = await Promise.all([
    getPlayersSlate(league.id, query, season),
    getRealGames(league.id, season),
    getSearchIndex(league.id),
  ]);
  const found = namedPlayer ? search.players.find((player) => player.id === namedPlayer) : undefined;
  if (namedPlayer && !found) return null;

  let nightDate = date;
  let night = games.filter((game) => game.date === nightDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  if (found && !gameForClub(night, found.teamId) && !namedGame) {
    const target = gameForTeam(found.teamId, datedOf(games), nightDate);
    if (target) {
      nightDate = target.date;
      night = games.filter((game) => game.date === nightDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    }
  }

  const boxed = collegeBoxedTeams(search.players);
  const defaultGame = collegeDefaultGame(night, boxed);
  const game =
    gameOnNight(night, namedGame) ??
    (found ? gameForClub(night, found.teamId) : null) ??
    defaultGame;

  if (!game) {
    return {
      league,
      dates,
      date: nightDate,
      today,
      requestedDate,
      night,
      game: null,
      defaultGameId: null,
      roster: { away: [], home: [] },
      player: null,
      team: null,
      opponent: null,
      log: [],
      props: [],
      research: null,
    };
  }

  const [awayLogs, homeLogs, props] = await Promise.all([clubLogs(game.away.team.id), clubLogs(game.home.team.id), getCbbNightProps(league.id, nightDate)]);
  const roster = collegeGameRoster(game, awayLogs, homeLogs);
  const named = namedPlayer ? collegeFindPlayer(namedPlayer, game, awayLogs, homeLogs) : null;
  if (namedPlayer && !named) return null;
  const opened = named?.player ?? collegeDefaultPlayer(game, roster, awayLogs, homeLogs);
  const team = named?.team ?? (opened ? (opened.teamId === game.home.team.id ? game.home.team : game.away.team) : null);
  const logs = team?.id === game.home.team.id ? homeLogs : team?.id === game.away.team.id ? awayLogs : null;
  const log = opened && team ? collegePlayerLog(opened.id, team, logs, games) : [];
  const opponent = team ? opponentOf(game, team) : null;
  const research =
    opened && team && opponent
      ? collegePlayerResearch({ player: opened, team, opponent, game, log, props, roster })
      : null;

  return {
    league,
    dates,
    date: nightDate,
    today,
    requestedDate,
    night,
    game,
    defaultGameId: defaultGame?.id ?? game.id,
    roster,
    player: opened,
    team,
    opponent,
    log,
    props,
    research,
  };
}
