import { cacheLife } from "next/cache";
import type { SearchPlayer } from "@/lib/search/catalog";
import type { SearchTrendNight } from "@/lib/search/trending";
import type { MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import type { MockupRest } from "@/lib/research/studio/teamRest";
import type { MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import type { MockupStandings } from "@/lib/research/studio/mockupStandings";
import type { MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import type { MockupWin } from "@/lib/research/studio/mockupWin";
import type { MockupComparison } from "@/lib/research/studio/mockupComparison";
import type { MockupInjuries } from "@/lib/research/studio/mockupInjuries";
import type { MockupLineups } from "@/lib/research/studio/mockupLineups";
import type { MockupBench } from "@/lib/research/studio/mockupBench";
import type { MockupCbbLineups } from "@/lib/research/studio/collegeLineups";
import type { MockupUsage } from "@/lib/research/studio/mockupUsage";
import type { MockupTop25 } from "@/lib/research/studio/mockupTop25";
import type { MockupSplits } from "@/lib/research/studio/mockupSplits";
import type { MockupNight } from "@/lib/research/studio/mockupNight";
import type { TeamBoxLine } from "@/lib/research/team/teamLog";
import { latestTeamGames } from "@/lib/latestTeamGames";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { leaguePerformers, type LeaguePerformers } from "@/lib/research/broadcast/playerBoard";
import { defaultSlateDate, easternSlateDay, nightForGameId, playerNightRequest, playerSlate } from "@/lib/slateDate";
import { clubRecords, type ClubRecord } from "@/lib/slateTeams";
import { NBA, SPORTSBOOKS } from "./fixtures/nba/league";
import { loadRealGames, realSlateDates, realSlateTonight } from "./fixtures/nba/realSchedule";
import { shareGameTeams, sharePlayerNight, shareSeasonCards } from "./shareSeasonCards";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import type {
  ClubBenchDepth,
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

/**
 * The Eastern calendar day. Cached for a minute so a tab link can prefetch the
 * next page. `connection()` would keep that page off the prefetch, and the
 * click would wait for the whole board.
 */
async function slateToday(): Promise<string> {
  "use cache";
  cacheLife("minutes");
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

/**
 * The Players night for this address. A named game fills in the night when the
 * date is left out. `requestedDate` is the date the URL named, for the redirect.
 */
export async function getPlayersSlate(
  leagueId: string,
  query: { date?: string | string[]; game?: string | string[] },
  season: SeasonYear = DEFAULT_SEASON,
): Promise<{ dates: SlateDate[]; date: string; today: string; requestedDate: string | undefined }> {
  const requestedDate = typeof query.date === "string" ? query.date : undefined;
  const gameId = typeof query.game === "string" ? query.game : undefined;
  const [schedule, populated, shell] = await Promise.all([
    getRealSlateDates(leagueId, season),
    getSavedPlayerNights(leagueId),
    !requestedDate && gameId ? getShellGames(leagueId, season) : Promise.resolve([]),
  ]);
  const gameDate = gameId ? nightForGameId(shell, gameId, defaultSlateDate(schedule)) : undefined;
  return { ...playerSlate(schedule, populated, playerNightRequest(requestedDate, gameDate)), requestedDate };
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

/** Both clubs' starters against bench before tip, for the last 10 and the season, per game in the same order. */
export async function getBenchDepth(leagueId: string, games: readonly Game[]): Promise<{ away: ClubBenchDepth; home: ClubBenchDepth }[]> {
  if (leagueId !== "nba" || games.length === 0) return games.map(() => ({ away: EMPTY_BENCH, home: EMPTY_BENCH }));
  const { loadBenchDepth } = await import("./fixtures/nba/realBenchLoad");
  return loadBenchDepth(games);
}

const EMPTY_BENCH: ClubBenchDepth = { l10: null, season: null };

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

/**
 * The season's games with one object per club. Pages that send the whole
 * season to the browser use this so the payload does not copy each team
 * once per game.
 */
export async function getSharedSeasonGames(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<Game[]> {
  return shareGameTeams(await getRealGames(leagueId, season));
}

/** Each club's conference from the saved standings. Any other league is an empty map. */
export async function getStandingConferences(leagueId: string): Promise<Record<string, "East" | "West">> {
  if (leagueId !== "nba") return {};
  const { loadStandingConferences } = await import("./fixtures/nba/realMatchupLoad");
  return loadStandingConferences();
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

/** The same night's leaders, kept so a return to the tab does not rebuild every log. */
export async function getCachedLeaders(season: SeasonYear, date: string): Promise<LeaderRow[]> {
  "use cache";
  cacheLife("max");
  const games = (await getRealGames("nba", season)).filter((game) => game.date === date);
  return getRealLeaders("nba", games);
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

/**
 * The Games board, with each club's team and injury list named once. The
 * cache stores copies, so the sharing happens after the read.
 */
export async function getSeasonCards(season: SeasonYear = DEFAULT_SEASON): Promise<SeasonBoardCard[]> {
  return shareSeasonCards(await getCachedSeasonCards(season));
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
 * The night already on the Players page, with each club and roster named once.
 * A player switch reads this from the page, so it does not ask the server again.
 */
export async function getPlayerNight(season: SeasonYear, date: string): Promise<PlayerNightLoad> {
  return sharePlayerNight(await getCachedPlayerNight(season, date));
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

/** Team comparison's profiles for the saved season. A team with no averages is absent. */
export async function getRealTeamProfiles(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<Map<string, TeamProfile>> {
  if (leagueId !== "nba") return new Map();
  const { loadRealProfiles } = await import("./fixtures/nba/realResearchLoad");
  return loadRealProfiles(season);
}

/**
 * Five players the mockups gallery can switch between, each the leading
 * scorer of a different club in the saved 2026-27 box scores. His chart is
 * that club's season totals. Any other league is an empty list.
 */
export async function getMockupCast(leagueId: string): Promise<MockupCastPlayer[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCast } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupCast();
}

/**
 * Both clubs' rest before the game the other tabs use, for those five players:
 * days off and the last eight days, from the saved schedule. Any other league is an empty list.
 */
export async function getMockupRest(leagueId: string): Promise<MockupRest[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupRest } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupRest();
}

/**
 * Every saved game on the night of each of those five players' games, the
 * game Health uses, earliest tip first. Any other league is an empty list.
 */
export async function getMockupNights(leagueId: string): Promise<MockupNight[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupNights } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupNights();
}

/**
 * The saved moneyline for those five players, on the soonest of his games
 * that still has both prices, or the most recent when none is ahead.
 * Any other league is an empty list.
 */
export async function getMockupWin(leagueId: string): Promise<MockupWin[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupWin } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupWin();
}

/**
 * Both clubs' saved team profiles (averages and league ranks for the last 3,
 * last 5 and season) for those five players, on the same game Health uses.
 * Any other league is an empty list.
 */
export async function getMockupComparison(leagueId: string): Promise<MockupComparison[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupComparison } = await import("./fixtures/nba/mockupComparisonLoad");
  return loadMockupComparison();
}

/**
 * Both clubs' saved injury reports for those five players, on the same game
 * Health uses: each row's minutes and points per game, and how the club's
 * leading scorer has done without him. Any other league is an empty list.
 */
export async function getMockupInjuries(leagueId: string): Promise<MockupInjuries[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupInjuries } = await import("./fixtures/nba/mockupInjuriesLoad");
  return loadMockupInjuries();
}

/**
 * Both clubs' starters for those five players, on the same game Health uses,
 * each with his samples, and whether the lineup is confirmed or expected.
 * Any other league is an empty list.
 */
export async function getMockupLineups(leagueId: string): Promise<MockupLineups[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupLineups } = await import("./fixtures/nba/mockupLineupsLoad");
  return loadMockupLineups();
}

/**
 * Both clubs' last five finished games before the matchup Health uses,
 * for those five players. Any other league is an empty list.
 */
export async function getMockupLastFive(leagueId: string): Promise<MockupLastFive[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupLastFive } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupLastFive();
}

/**
 * Both clubs' saved conference rank, record, home, and road for those five
 * players, on the same game Health uses. Any other league is an empty list.
 */
export async function getMockupStandings(leagueId: string): Promise<MockupStandings[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupStandings } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupStandings();
}

/**
 * Both clubs' latest saved spread, moneyline, and total for those five
 * players, on the same game Health uses, with the open-to-latest path when
 * both saves exist. Any other league is an empty list.
 */
export async function getMockupOdds(leagueId: string): Promise<MockupOdds[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupOdds } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupOdds();
}

/**
 * The saved play-by-play for each of the five mockup players, on his club's
 * most recent final. Any other league is an empty list.
 */
export async function getMockupLive(leagueId: string): Promise<MockupLive[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupLive } = await import("./fixtures/nba/mockupLiveLoad");
  return loadMockupLive();
}

/** Five college players for the mockups College group. Any league other than the NBA host route is empty. */
export async function getMockupCbbCast(leagueId: string): Promise<MockupCastPlayer[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbCast } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbCast();
}

/** Both clubs' rest from the saved college schedule, for the five college players. */
export async function getMockupCbbRest(leagueId: string): Promise<MockupRest[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbRest } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbRest();
}

export async function getMockupCbbWin(leagueId: string): Promise<MockupWin[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbWin } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbWin();
}

export async function getMockupCbbLastFive(leagueId: string): Promise<MockupLastFive[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbLastFive } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbLastFive();
}

export async function getMockupCbbStandings(leagueId: string): Promise<MockupStandings[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbStandings } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbStandings();
}

export async function getMockupCbbOdds(leagueId: string): Promise<MockupOdds[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbOdds } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbOdds();
}

export async function getMockupCbbLive(leagueId: string): Promise<MockupLive[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbLive } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbLive();
}

export async function getMockupCbbBench(leagueId: string): Promise<MockupBench[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbBench } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbBench();
}

export async function getMockupCbbLineups(leagueId: string): Promise<MockupCbbLineups[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbLineups } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbLineups();
}

export async function getMockupCbbUsage(leagueId: string): Promise<MockupUsage[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbUsage } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbUsage();
}

export async function getMockupCbbTop25(leagueId: string): Promise<MockupTop25[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbTop25 } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbTop25();
}

export async function getMockupCbbSplits(leagueId: string): Promise<MockupSplits[]> {
  if (leagueId !== "nba") return [];
  const { loadMockupCbbSplits } = await import("./fixtures/cbb/cbbMockupLoad");
  return loadMockupCbbSplits();
}

/** Points, rebounds and assists for each club in each saved game. A game with no played rows is absent. */
export async function getTeamBoxLines(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<TeamBoxLine[]> {
  if (leagueId !== "nba") return [];
  const { loadTeamBoxLines } = await import("./fixtures/nba/realResearchLoad");
  return loadTeamBoxLines(season);
}
