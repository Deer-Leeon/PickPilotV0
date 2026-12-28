import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { ensureSavedNba } from "./savedNba";
import { phoneSavedFiles, readSupabaseEnv } from "./supabaseEnv";
import type { MockupCastPlayer } from "@/lib/research/studio/mockupCast";
import type { MockupRest } from "@/lib/research/studio/teamRest";
import type { MockupLastFive } from "@/lib/research/studio/mockupLastFive";
import type { MockupStandings } from "@/lib/research/studio/mockupStandings";
import type { MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { nbaGameLive, nbaGameLiveLineupFromSource } from "@/lib/research/studio/nbaGameLive";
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
import type { LeaguePerformers } from "@/lib/research/broadcast/playerBoard";
import type { PlayerFile, PlayerNightBoard } from "@/lib/research/broadcast/playerFile";
import type { SearchIndex } from "@/lib/search/trending";
import { shellGames, slateDatesFor, unpackGames, type PackedGames, type ShellSeason } from "@/lib/shellSeason";
import { packLeaderBoard, type PackedLeaderBoard } from "@/lib/research/studio/leaderBoard";
import { EMPTY_CLUB_SHARE } from "@/lib/research/studio/clubShare";
import { defaultSlateDate, easternSlateDay, nightForGameId, playerNightRequest, playerSlate } from "@/lib/slateDate";
import type { ClubRecord } from "@/lib/slateTeams";
import type { DataPulse } from "./dataChecks";
import { CBB } from "./fixtures/cbb/league";
import { NBA, SPORTSBOOKS } from "./fixtures/nba/league";
import { realSlateDates } from "./fixtures/nba/realSchedule";
import { sharePlayerNight, shareSeasonCards } from "./shareSeasonCards";
import { cbbStudioRevision, readCbbClub, readCbbGameTape, readCbbLeaders, readCbbProps, readCbbShared } from "./cbbStudioFiles/read";
import type { CbbClubFile, CbbClubTotalsFile, CbbGameTape, CbbPollsFile } from "./cbbStudioFiles/build";
import type { MatchupFile, NbaGameTape } from "./studioFiles/format";
import { COMPUTED_VERSION, readNbaGameTape, readNight, readNightBoard, readPlayerFiles, readPlayerNight, readShared, refreshStudioManifest, studioManifest, studioRevision, type PlayerNightRead } from "./studioFiles/read";
import { DEFAULT_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";
import type {
  ClubBenchDepth,
  ClubShare,
  Game,
  InjuryReportEntry,
  League,
  RealMatchupSource,
  SlateDate,
  Sportsbook,
  TeamProfile,
} from "./types";

/**
 * The only door between the UI and the data.
 *
 * Pages call these functions and nothing else in src/data. With Supabase keys
 * they read the small published files (`studioFiles/` for the NBA, `cbbStudioFiles/`
 * for college), and only the ones the page needs. Without keys the same files
 * are worked out from the saved JSON.
 */

export async function getLeague(leagueId: string): Promise<League | null> {
  if (leagueId === NBA.id) return NBA;
  if (leagueId === CBB.id) return CBB;
  return null;
}

/** Every league the app covers, in menu order. The league menu lists them. */
export async function getLeagues(): Promise<League[]> {
  return [NBA, CBB];
}

/** The books whose prices the board compares, in display order. */
export async function getSportsbooks(leagueId: string): Promise<Sportsbook[]> {
  return leagueId === NBA.id || leagueId === CBB.id ? [...SPORTSBOOKS] : [];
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

/** The mockups gallery reads the whole save. It is served on the local workbench only. */
async function liveNba(): Promise<void> {
  if (!phoneSavedFiles() && readSupabaseEnv() !== null && process.env.NODE_ENV !== "test") await connection();
  await ensureSavedNba();
}

/** The current revision, where a change means keep-current published new files, when its prices and injuries were last confirmed, and this server's clock in milliseconds, so an age does not depend on the reader's. */
export async function getNbaPulse(): Promise<DataPulse> {
  const pulse = await studioRevision();
  await connection();
  return { ...pulse, now: Date.now() };
}

/** The published revision for this league, when its prices were last confirmed, and this server's clock. */
export async function getStudioPulse(leagueId: string): Promise<DataPulse> {
  if (leagueId === CBB.id) {
    const pulse = await cbbStudioRevision();
    await connection();
    return { ...pulse, now: Date.now() };
  }
  return getNbaPulse();
}

/**
 * Each Players night's current file name, by date. A night the browser holds
 * is still current while its name is the same. Empty without published files.
 */
export async function getNightVersions(leagueId: string): Promise<Record<string, string>> {
  if (leagueId !== "nba") return {};
  const prefix = "night/";
  const files = Object.entries((await studioManifest())?.files ?? {});
  return Object.fromEntries(files.flatMap(([key, name]) => (key.startsWith(prefix) ? [[key.slice(prefix.length), name]] : [])));
}

/** Nights in the season. Today is the Eastern day, or the next night that has games. */
export async function getRealSlateDates(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<SlateDate[]> {
  if (leagueId === "cbb") {
    if (season !== DEFAULT_SEASON) return [];
    const [shell, today] = await Promise.all([readCbbShared("shell"), slateToday()]);
    return slateDatesFor(shell.season.nights.map((night) => ({ date: night.date, gameCount: night.games.length })), today);
  }
  if (leagueId !== "nba") return [];
  if (season !== DEFAULT_SEASON) return realSlateDates(await getRealGames(leagueId, season), await slateToday());
  const [shell, today] = await Promise.all([readShared("shell"), slateToday()]);
  return slateDatesFor(shell.season.nights.map((night) => ({ date: night.date, gameCount: night.games.length })), today);
}

/** Dates that have a saved roster or a saved prop. The Players page opens on tonight's, or the next of these. */
export async function getSavedPlayerNights(leagueId: string): Promise<ReadonlySet<string>> {
  if (leagueId !== "nba") return new Set();
  return new Set((await readShared("shell")).playerNights);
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
    !requestedDate && gameId ? getShellSeason(leagueId) : Promise.resolve(null),
  ]);
  const gameDate = gameId ? nightForGameId(shell ? shellGames(shell) : [], gameId, defaultSlateDate(schedule)) : undefined;
  return { ...playerSlate(schedule, populated, playerNightRequest(requestedDate, gameDate)), requestedDate };
}

/** Wins and losses from the season's finals. The date menu sorts by these and never shows them. */
export async function getClubRecords(leagueId: string): Promise<ClubRecord[]> {
  if (leagueId === "cbb") return (await readCbbShared("shell")).records;
  if (leagueId !== "nba") return [];
  return (await readShared("shell")).records;
}

/** Who plays and when, for the rail and the slip. Scores and prices stay on the page that needs them. */
export async function getShellSeason(leagueId: string): Promise<ShellSeason> {
  if (leagueId === "cbb") return (await readCbbShared("shell")).season;
  if (leagueId !== "nba") return { teams: [], nights: [] };
  return (await readShared("shell")).season;
}

/** Players the top search can open, each on the club he was last with, and who is moving on each night. */
export async function getSearchIndex(leagueId: string): Promise<SearchIndex> {
  if (leagueId === "cbb") return readCbbShared("search");
  if (leagueId !== "nba") return { players: [], trends: [] };
  return readShared("search");
}

const unpacked = new WeakMap<PackedGames, Game[]>();

function gamesIn(packed: PackedGames): Game[] {
  const have = unpacked.get(packed);
  if (have) return have;
  const games = unpackGames(packed);
  unpacked.set(packed, games);
  return games;
}

/** Every saved game in one season, in schedule order, with one object per club. */
export async function getRealGames(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<Game[]> {
  if (leagueId === "cbb") return season === DEFAULT_SEASON ? gamesIn(await readCbbShared("season")) : [];
  if (leagueId !== "nba") return [];
  return gamesIn(season === PRIOR_SEASON ? (await readShared("history")).prior : await readShared("season"));
}

/** The matchup files for these games, with where each game sits in its night. */
async function matchupPlaces(games: readonly Game[]): Promise<{ file: MatchupFile; index: number }[]> {
  const season = await getRealGames("nba");
  const dates = [...new Set(games.map((game) => game.date))];
  const files = new Map(await Promise.all(dates.map(async (date) => [date, await readNight("matchup", date)] as const)));
  return games.flatMap((game) => {
    const file = files.get(game.date);
    const index = season.filter((entry) => entry.date === game.date).findIndex((entry) => entry.id === game.id);
    return file && index >= 0 ? [{ file, index }] : [];
  });
}

/** Saved lineups, samples, and the current injury list for these games, in the same order. */
export async function getRealMatchupSources(games: readonly Game[]): Promise<RealMatchupSource[]> {
  if (games.length === 0) return [];
  return (await matchupPlaces(games)).flatMap(({ file, index }) => file.sources[index] ?? []);
}

/** Saved AP weeks, for Top 25 opponent rank as of each earlier tip. */
export async function getCbbPolls(): Promise<CbbPollsFile["polls"]> {
  return (await readCbbShared("polls")).polls;
}

/** One club's saved box rows. Null when that club has no saved box. */
export async function getCbbClubBoxes(teamId: string): Promise<CbbClubFile | null> {
  return readCbbClub(teamId);
}

/** Every scored D-I club-game, with box totals when that club saved a box. */
export async function getCbbClubTotals(): Promise<CbbClubTotalsFile["games"]> {
  return (await readCbbShared("club-totals")).games;
}

/** One final's halves and plays. Null for a scheduled game or a final with neither. */
export async function getCbbGameTape(date: string, gameId: string): Promise<CbbGameTape | null> {
  return readCbbGameTape(date, gameId);
}

/** One NBA live or final game's saved plays. Null for a scheduled game, or a live or final game with none. */
export async function getNbaGameTape(date: string, gameId: string): Promise<NbaGameTape | null> {
  return readNbaGameTape(date, gameId);
}

/** One club's live or final score on the night strip. Null when that game has not started. */
export interface LiveMatchupNightGame {
  id: string;
  status: Game["status"];
  awayScore: number | null;
  homeScore: number | null;
}

/** The night's scores and the opened game's tape, for an open live Matchup. */
export interface LiveMatchup {
  games: LiveMatchupNightGame[];
  live: MockupLive | null;
}

function shownNightScore(status: Game["status"], score: number | null | undefined): number | null {
  return (status === "live" || status === "final") && typeof score === "number" ? score : null;
}

/**
 * The published night and the opened game's tape. Null when that game is not
 * on the night. A scheduled game has no Game row.
 */
export async function getLiveMatchup(date: string, gameId: string): Promise<LiveMatchup | null> {
  await refreshStudioManifest();
  const games = (await getRealGames("nba")).filter((game) => game.date === date);
  const opened = games.find((game) => game.id === gameId);
  if (!opened) return null;
  const night = games.map((game) => ({
    id: game.id,
    status: game.status,
    awayScore: shownNightScore(game.status, game.away.score),
    homeScore: shownNightScore(game.status, game.home.score),
  }));
  if (opened.status !== "live" && opened.status !== "final") return { games: night, live: null };
  const [tape, sources] = await Promise.all([getNbaGameTape(opened.date, opened.id), getRealMatchupSources([opened])]);
  const live = nbaGameLive(opened, tape?.plays ?? null, nbaGameLiveLineupFromSource(sources[0] ?? null));
  const board = live?.status === "live" ? live.score : null;
  const shown =
    board && board.away !== null && board.home !== null
      ? night.map((game) => (game.id === opened.id ? { ...game, awayScore: board.away, homeScore: board.home } : game))
      : night;
  return { games: shown, live };
}

/** Both clubs' starters against bench before tip, for the last 10 and the season, per game in the same order. */
export async function getBenchDepth(leagueId: string, games: readonly Game[]): Promise<{ away: ClubBenchDepth; home: ClubBenchDepth }[]> {
  if (leagueId !== "nba" || games.length === 0) return games.map(() => ({ away: EMPTY_BENCH, home: EMPTY_BENCH }));
  return (await matchupPlaces(games)).flatMap(({ file, index }) => file.depth[index] ?? []);
}

const EMPTY_BENCH: ClubBenchDepth = { l10: null, season: null };

const EMPTY_SHARE_PAIR = { away: EMPTY_CLUB_SHARE, home: EMPTY_CLUB_SHARE };

/** Both clubs' Scoring share from boxes before tip, per game in the same order. Missing share stays blank. */
export async function getClubShare(leagueId: string, games: readonly Game[]): Promise<{ away: ClubShare; home: ClubShare }[]> {
  if (leagueId !== "nba" || games.length === 0) return games.map(() => EMPTY_SHARE_PAIR);
  const places = await matchupPlaces(games);
  return games.map((_, order) => {
    const place = places[order];
    return place ? (place.file.share[place.index] ?? EMPTY_SHARE_PAIR) : EMPTY_SHARE_PAIR;
  });
}

/** Each club's conference from the saved standings. Any other league is an empty map. */
export async function getStandingConferences(leagueId: string): Promise<Record<string, string>> {
  if (leagueId !== "nba") return {};
  return (await readShared("clubs")).conferences;
}

/** One night's player props that have a real sample and a price, with each player written once. */
export async function getNightLeaders(leagueId: string, date: string): Promise<PackedLeaderBoard> {
  if (leagueId === "cbb") return packLeaderBoard(date, (await readCbbLeaders(date)).rows);
  return packLeaderBoard(date, leagueId === "nba" ? await readNight("leaders", date) : []);
}

/** That night's packed college props. Any other league is an empty list. */
export async function getCbbNightProps(leagueId: string, date: string) {
  if (leagueId !== "cbb") return [];
  return (await readCbbProps(date)).props;
}

export interface SeasonBoardCard {
  game: Game;
  awayInjuries: InjuryReportEntry[];
  homeInjuries: InjuryReportEntry[];
}

/** One night of the Games board. A finished game shows no injuries. The date menu asks for that night again. */
export async function getNightCards(leagueId: string, date: string): Promise<SeasonBoardCard[]> {
  if (leagueId === "cbb") {
    const games = await getRealGames(leagueId);
    return shareSeasonCards(
      games.filter((game) => game.date === date).map((game) => ({ game, awayInjuries: [], homeInjuries: [] })),
    );
  }
  if (leagueId !== "nba") return [];
  const [games, injuries] = await Promise.all([getRealGames(leagueId), readShared("injuries")]);
  const cards = games
    .filter((game) => game.date === date)
    .map((game) => {
      const listed = (id: string): InjuryReportEntry[] => (game.status === "scheduled" ? (injuries[id] ?? []) : []);
      return { game, awayInjuries: listed(game.away.team.id), homeInjuries: listed(game.home.team.id) };
    });
  return shareSeasonCards(cards);
}

export type { PlayerNightRead };

const EMPTY_PLAYER_NIGHT: PlayerNightRead = { games: [], matchups: [], rows: [], version: COMPUTED_VERSION, research: [] };

/** One night's board and the named player's research, with each club and roster named once. Any league other than the NBA is empty. */
export async function getPlayerNightView(leagueId: string, date: string, playerId: string | null): Promise<PlayerNightRead> {
  if (leagueId !== "nba") return EMPTY_PLAYER_NIGHT;
  return sharePlayerNight(await readPlayerNight(date, playerId));
}

/** A night's board by its file name. The browser asks for this before a night is opened. */
export async function getNightBoard(leagueId: string, date: string, version: string): Promise<PlayerNightBoard | null> {
  if (leagueId !== "nba" || !(await openableNight(date, version))) return null;
  return readNightBoard(date, version);
}

/** One player's research on a night, and the player across from him. Empty when neither has any. */
export async function getPlayerFiles(leagueId: string, date: string, version: string, playerId: string): Promise<PlayerFile[] | null> {
  if (leagueId !== "nba" || !(await openableNight(date, version))) return null;
  return readPlayerFiles(date, version, playerId);
}

const FILE_NAME = /^[0-9a-f]{24}$/;

/** A published file name, or a night of the season on a machine that has no published files. */
async function openableNight(date: string, version: string): Promise<boolean> {
  if (version !== COMPUTED_VERSION) return FILE_NAME.test(version);
  return (await readShared("shell")).season.nights.some((night) => night.date === date);
}

/**
 * The best last-10 hit rates in the league, from each club's latest
 * final. The result does not follow a night, a search or a stat chip.
 */
export async function getLeaguePerformers(leagueId: string): Promise<LeaguePerformers> {
  if (leagueId !== "nba") return { rows: [], dates: {} };
  return readShared("performers");
}

/** Team comparison's profiles for the season. A team with no averages is absent. */
export async function getRealTeamProfiles(leagueId: string): Promise<Map<string, TeamProfile>> {
  if (leagueId !== "nba") return new Map();
  return new Map((await readShared("clubs")).profiles);
}

/** Points, rebounds and assists for each club in each saved game. A game with no played rows is absent. */
export async function getTeamBoxLines(leagueId: string, season: SeasonYear = DEFAULT_SEASON): Promise<TeamBoxLine[]> {
  if (leagueId !== "nba") return [];
  const history = await readShared("history");
  return season === PRIOR_SEASON ? history.priorBoxes : history.boxes;
}

/**
 * Five players the mockups gallery can switch between, each the leading
 * scorer of a different club in the saved 2026-27 box scores. His chart is
 * that club's season totals. Any other league is an empty list.
 */
export async function getMockupCast(leagueId: string): Promise<MockupCastPlayer[]> {
  if (leagueId !== "nba") return [];
  await liveNba();
  const { loadMockupCast } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupCast();
}

/**
 * Both clubs' rest before the game the other tabs use, for those five players:
 * days off and the last eight days, from the saved schedule. Any other league is an empty list.
 */
export async function getMockupRest(leagueId: string): Promise<MockupRest[]> {
  if (leagueId !== "nba") return [];
  await liveNba();
  const { loadMockupRest } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupRest();
}

/**
 * Every saved game on the night of each of those five players' games, the
 * game Health uses, earliest tip first. Any other league is an empty list.
 */
export async function getMockupNights(leagueId: string): Promise<MockupNight[]> {
  if (leagueId !== "nba") return [];
  await liveNba();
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
  await liveNba();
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
  await liveNba();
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
  await liveNba();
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
  await liveNba();
  const { loadMockupLineups } = await import("./fixtures/nba/mockupLineupsLoad");
  return loadMockupLineups();
}

/**
 * Both clubs' last five finished games before the matchup Health uses,
 * for those five players. Any other league is an empty list.
 */
export async function getMockupLastFive(leagueId: string): Promise<MockupLastFive[]> {
  if (leagueId !== "nba") return [];
  await liveNba();
  const { loadMockupLastFive } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupLastFive();
}

/**
 * Both clubs' saved conference rank, record, home, and road for those five
 * players, on the same game Health uses. Any other league is an empty list.
 */
export async function getMockupStandings(leagueId: string): Promise<MockupStandings[]> {
  if (leagueId !== "nba") return [];
  await liveNba();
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
  await liveNba();
  const { loadMockupOdds } = await import("./fixtures/nba/realMatchupLoad");
  return loadMockupOdds();
}

/**
 * The saved play-by-play for each of the five mockup players, on his club's
 * most recent final. Any other league is an empty list.
 */
export async function getMockupLive(leagueId: string): Promise<MockupLive[]> {
  if (leagueId !== "nba") return [];
  await liveNba();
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
