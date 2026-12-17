import { cacheLife } from "next/cache";
import { connection } from "next/server";
import type { SearchPlayer } from "@/lib/search/catalog";
import type { SearchTrendNight } from "@/lib/search/trending";
import type { TeamBoxLine } from "@/lib/research/team/teamLog";
import { latestTeamGames } from "@/lib/latestTeamGames";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { leaguePerformers, type LeaguePerformers } from "@/lib/research/broadcast/playerBoard";
import { easternSlateDay } from "@/lib/slateDate";
import { clubRecords, type ClubRecord } from "@/lib/slateTeams";
import { NBA, SPORTSBOOKS } from "./fixtures/nba/league";
import { loadRealGames, realSlateDates, realSlateTonight } from "./fixtures/nba/realSchedule";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import type {
  Game,
  GameMatchup,
  InjuryReportEntry,
  LeaderRow,
  League,
  PlayerResearch,
  RealMatchupSource,
  ShellGame,
  SlateDate,
  Sportsbook,
  TeamProfile,
} from "./types";

/**
 * The only door between the UI and the data.
 *
 * Pages call these functions and nothing else in src/data. They read the
 * saved NBA files. When the backend exists, each body becomes a fetch to the
 * matching endpoint and the signatures stay the same, so no page or component
 * changes. Every function is async for that reason.
 */

export async function getLeague(leagueId: string): Promise<League | null> {
  return leagueId === NBA.id ? NBA : null;
}

/** Every league the app covers, in menu order. The league menu lists them. */
export async function getLeagues(): Promise<League[]> {
  return [NBA];
}

/** The books whose prices the board compares, in display order. */
export async function getSportsbooks(leagueId: string): Promise<Sportsbook[]> {
  return leagueId === NBA.id ? [...SPORTSBOOKS] : [];
}

/** The Eastern calendar day for this request. Read once, after the response is tied to the request. */
async function slateToday(): Promise<string> {
  await connection();
  return easternSlateDay();
}

/** Nights in one saved season. Today is the Eastern day, or the next night that has games. */
export async function getRealSlateDates(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<SlateDate[]> {
  if (leagueId !== "nba") return [];
  return realSlateDates(loadRealGames(season), await slateToday());
}

/** Dates that have a saved roster or a saved prop. The Players page opens on the newest of these. */
export async function getSavedPlayerNights(leagueId: string): Promise<ReadonlySet<string>> {
  if (leagueId !== "nba") return new Set();
  const { savedPlayerNightDates } = await import("./fixtures/nba/realResearchLoad");
  return savedPlayerNightDates();
}

/** Wins and losses from the finals of one season. The date menu sorts by these and never shows them. */
export async function getClubRecords(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<ClubRecord[]> {
  if (leagueId !== "nba") return [];
  return clubRecords(
    loadRealGames(season).map((game) => ({
      status: game.status,
      away: { id: game.away.team.id, score: game.away.score ?? null },
      home: { id: game.home.team.id, score: game.home.score ?? null },
    })),
  );
}

/** Players the top search can open. Each one is on the club he was last with. */
export async function getSearchPlayers(leagueId: string): Promise<SearchPlayer[]> {
  if (leagueId !== "nba") return [];
  const { loadSearchPlayers } = await import("./fixtures/nba/searchPlayers");
  return loadSearchPlayers();
}

/** Who is moving on each night: last five against the season, for the search. */
export async function getSearchTrends(leagueId: string): Promise<SearchTrendNight[]> {
  if (leagueId !== "nba") return [];
  const { loadSearchTrends } = await import("./fixtures/nba/searchTrends");
  return loadSearchTrends();
}

/** Who plays and when, for the rail and the slip. Scores and prices stay on the page that needs them. */
export async function getShellGames(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<ShellGame[]> {
  if (leagueId !== "nba") return [];
  return loadRealGames(season).map(({ id, date, startsAt, away, home }) => ({
    id,
    date,
    startsAt,
    away: { team: away.team },
    home: { team: home.team },
  }));
}

/** Saved lineups, samples, and the current injury list for these games. The files are the source. */
export async function getRealMatchupSources(games: readonly Game[]): Promise<RealMatchupSource[]> {
  if (games.length === 0) return [];
  const { loadRealMatchupSources } = await import("./fixtures/nba/realMatchupLoad");
  return loadRealMatchupSources(games);
}

/** Saved-schedule games on a date, in tip-off order. Defaults to today, or the next night with games. */
export async function getRealSlate(leagueId: string, date?: string, season: SeasonYear = DEFAULT_SEASON): Promise<Game[]> {
  if (leagueId !== "nba") return [];
  const games = loadRealGames(season);
  const target = date ?? realSlateTonight(await slateToday(), season);
  return games.filter((game) => game.date === target);
}

/** Every saved game in one season, in schedule order. The date menus read this. */
export async function getRealGames(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<Game[]> {
  if (leagueId !== "nba") return [];
  return loadRealGames(season);
}

/** Props, log, and shot zones for one player in one saved game. */
export async function getRealPlayerResearch(leagueId: string, playerId: string, game: Game): Promise<PlayerResearch | null> {
  if (leagueId !== "nba") return null;
  const { loadRealResearch } = await import("./fixtures/nba/realResearchLoad");
  return loadRealResearch(game, playerId);
}

/** Rosters and featured props for these saved games. */
export async function getRealPropMatchups(leagueId: string, games: readonly Game[]): Promise<GameMatchup[]> {
  if (leagueId !== "nba" || games.length === 0) return [];
  const { loadRealMatchups } = await import("./fixtures/nba/realResearchLoad");
  return loadRealMatchups(games);
}

/** One night's player props that have a real sample. */
export async function getRealLeaders(leagueId: string, games: readonly Game[]): Promise<LeaderRow[]> {
  if (leagueId !== "nba" || games.length === 0) return [];
  const { loadRealLeaders } = await import("./fixtures/nba/realResearchLoad");
  return loadRealLeaders(games);
}

/** The saved injury list for the teams in these games. Finals stay empty. */
export async function getRealInjuryCards(leagueId: string, games: readonly Game[]): Promise<{ away: InjuryReportEntry[]; home: InjuryReportEntry[] }[]> {
  if (leagueId !== "nba") return games.map(() => ({ away: [], home: [] }));
  const { loadScheduledInjuries } = await import("./fixtures/nba/realMatchupLoad");
  return loadScheduledInjuries(games);
}

export interface SeasonBoardCard {
  game: Game;
  awayInjuries: InjuryReportEntry[];
  homeInjuries: InjuryReportEntry[];
}

/**
 * One season's Games board. The saved files change only when the site is
 * deployed, so a later visit reads this instead of scanning the logs again.
 */
export async function getCachedSeasonCards(season: SeasonYear = DEFAULT_SEASON): Promise<SeasonBoardCard[]> {
  "use cache";
  cacheLife("max");
  const games = await getRealGames("nba", season);
  const injuries = await getRealInjuryCards("nba", games);
  return games.map((game, index) => ({
    game,
    awayInjuries: injuries[index]?.away ?? [],
    homeInjuries: injuries[index]?.home ?? [],
  }));
}

export interface PlayerNightLoad {
  games: Game[];
  matchups: GameMatchup[];
  research: PlayerResearch[];
}

/** Rosters, props and logs for these games. A player kept from two games keeps the later one. */
async function loadPlayerNight(games: Game[]): Promise<PlayerNightLoad> {
  const matchups = await getRealPropMatchups("nba", games);
  const researchById = new Map<string, PlayerResearch>();
  for (let index = 0; index < games.length; index++) {
    const matchup = matchups[index];
    const game = games[index];
    if (!matchup || !game) continue;
    for (const roster of [matchup.rosters.away, matchup.rosters.home]) {
      for (const entry of [...roster.starters, ...roster.bench]) {
        const detail = await getRealPlayerResearch("nba", entry.player.id, game);
        if (detail) researchById.set(entry.player.id, detail);
      }
    }
  }
  return { games, matchups, research: [...researchById.values()] };
}

/**
 * Every roster player's research for one night. A player switch reads this
 * from the page already on screen, so it does not ask the server again.
 */
export async function getCachedPlayerNight(season: SeasonYear, date: string): Promise<PlayerNightLoad> {
  "use cache";
  cacheLife("max");
  const games = (await getRealGames("nba", season)).filter((game) => game.date === date);
  return loadPlayerNight(games);
}

/**
 * The best last-10 hit rates in the league, from each club's latest
 * final. The result does not follow a night, a search or a stat chip.
 */
export async function getCachedLeaguePerformers(season: SeasonYear = DEFAULT_SEASON): Promise<LeaguePerformers> {
  "use cache";
  cacheLife("max");
  const night = await loadPlayerNight(latestTeamGames(loadRealGames(season)));
  const board = broadcastPropBoard(
    night.games,
    night.matchups,
    new Map(night.research.map((item) => [item.player.id, item])),
  );
  return leaguePerformers(
    board,
    new Map(night.games.map((game) => [game.id, game.date])),
  );
}

/** Team efficiency for the saved season. A team with no averages is absent. */
export async function getRealTeamProfiles(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<Map<string, TeamProfile>> {
  if (leagueId !== "nba") return new Map();
  const { loadRealProfiles } = await import("./fixtures/nba/realResearchLoad");
  return loadRealProfiles(season);
}

/** Points, rebounds and assists for each club in each saved game. A game with no played rows is absent. */
export async function getTeamBoxLines(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<TeamBoxLine[]> {
  if (leagueId !== "nba") return [];
  const { loadTeamBoxLines } = await import("./fixtures/nba/realResearchLoad");
  return loadTeamBoxLines(season);
}
