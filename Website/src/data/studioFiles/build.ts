import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { latestTeamGames } from "@/lib/latestTeamGames";
import { packBoardRows } from "@/lib/research/broadcast/boardRowPack";
import { broadcastPropBoard } from "@/lib/research/broadcast/broadcastProps";
import { leaguePerformers } from "@/lib/research/broadcast/playerBoard";
import { nightMatchup, toPlayerFile, type PlayerFile } from "@/lib/research/broadcast/playerFile";
import { playerNightView } from "@/lib/research/broadcast/playerNightView";
import { comparedPlayer } from "@/lib/research/broadcast/propQueue";
import { DEFAULT_SEASON, PRIOR_SEASON } from "@/lib/season";
import { packGames, packShellSeason } from "@/lib/shellSeason";
import { clubRecords } from "@/lib/slateTeams";
import { loadBenchDepth } from "../fixtures/nba/realBenchLoad";
import { loadClubShare } from "../fixtures/nba/realShareLoad";
import { loadClubInjuries, loadRealMatchupSources, loadStandingConferences } from "../fixtures/nba/realMatchupLoad";
import { loadRealLeaders, loadRealMatchups, loadRealProfiles, loadRealResearch, loadTeamBoxLines, savedPlayerNightDates } from "../fixtures/nba/realResearchLoad";
import { loadRealGames } from "../fixtures/nba/realSchedule";
import type { SavedPlayGame } from "../fixtures/nba/realPlays";
import { nbaDir } from "../dataPaths";
import { loadSearchAppearances } from "../fixtures/nba/searchAppearances";
import { loadSearchPlayers } from "../fixtures/nba/searchPlayers";
import { loadSearchTrends } from "../fixtures/nba/searchTrends";
import { slimLog } from "../shareSeasonCards";
import type { Game, GameMatchup, PlayerResearch } from "../types";
import type { GameTapeKey, NbaGameTape, NightFiles, NightKind, SharedFiles, SharedKey } from "./format";

/**
 * Every file the Studio pages read, worked out from the save already in
 * memory (`ensureSavedNba`). The publisher, the build and a machine without
 * keys all call these, so a page shows the same numbers whichever one ran.
 */

/** Rosters, props and logs for these games. A player kept from two games keeps the later one. */
function researchFor(games: readonly Game[]): { matchups: GameMatchup[]; research: PlayerResearch[] } {
  const matchups = loadRealMatchups(games);
  const byId = new Map<string, PlayerResearch>();
  games.forEach((game, index) => {
    const rosters = matchups[index]?.rosters;
    if (!rosters) return;
    for (const entry of [rosters.away, rosters.home].flatMap((side) => [...side.starters, ...side.bench])) {
      const research = loadRealResearch(game, entry.player.id);
      if (research) byId.set(entry.player.id, research);
    }
  });
  return { matchups, research: [...byId.values()] };
}

function gamesOn(date: string): Game[] {
  return loadRealGames(DEFAULT_SEASON).filter((game) => game.date === date);
}

export interface BuiltNight {
  /** The night's file, before its players' files have names. */
  board: Omit<NightFiles["night"], "players">;
  players: Map<string, PlayerFile>;
}

/** One night's board and each player's research. */
export function buildPlayerNight(date: string): BuiltNight {
  const games = gamesOn(date);
  const { matchups, research } = researchFor(games);
  const { rows } = playerNightView(games, matchups, research, null);
  const board = broadcastPropBoard(games, matchups, new Map());
  const partners: Record<string, string> = {};
  for (const player of board.flatMap((game) => game.players)) {
    const partner = comparedPlayer(player, board);
    if (partner) partners[player.id] = partner.id;
  }
  const players = new Map(
    research.map((item) => [item.player.id, toPlayerFile({ ...item, gameLog: slimLog(item.gameLog), priorLog: slimLog(item.priorLog), olderLog: slimLog(item.olderLog ?? []) })]),
  );
  return { board: { games, matchups: matchups.map(nightMatchup), rows: packBoardRows(rows), partners }, players };
}

const nightBuilders: { [K in Exclude<NightKind, "night">]: (date: string) => NightFiles[K] } = {
  leaders: (date) => loadRealLeaders(gamesOn(date)),
  matchup: (date) => {
    const games = gamesOn(date);
    return { sources: loadRealMatchupSources(games), depth: loadBenchDepth(games), share: loadClubShare(games) };
  },
};

export function buildNightFile<K extends Exclude<NightKind, "night">>(kind: K, date: string): NightFiles[K] {
  return nightBuilders[kind](date);
}

const sharedBuilders: { [K in SharedKey]: () => SharedFiles[K] } = {
  shell: () => {
    const games = loadRealGames(DEFAULT_SEASON);
    return {
      season: packShellSeason(games),
      records: clubRecords(
        games.map((game) => ({
          status: game.status,
          away: { id: game.away.team.id, score: game.away.score ?? null },
          home: { id: game.home.team.id, score: game.home.score ?? null },
        })),
      ),
      playerNights: [...savedPlayerNightDates()].sort(),
    };
  },
  search: () => ({ players: loadSearchPlayers(), trends: loadSearchTrends(), appearances: loadSearchAppearances() }),
  // The best last-10 hit rates in the league, from each club's latest final.
  performers: () => {
    const games = latestTeamGames(loadRealGames(DEFAULT_SEASON));
    const { matchups, research } = researchFor(games);
    const board = broadcastPropBoard(games, matchups, new Map(research.map((item) => [item.player.id, item])));
    return leaguePerformers(board, new Map(games.map((game) => [game.id, game.date])));
  },
  season: () => packGames(loadRealGames(DEFAULT_SEASON)),
  injuries: () => loadClubInjuries(),
  clubs: () => ({ profiles: [...loadRealProfiles(DEFAULT_SEASON)], conferences: loadStandingConferences() }),
  history: () => ({ prior: packGames(loadRealGames(PRIOR_SEASON)), boxes: loadTeamBoxLines(DEFAULT_SEASON), priorBoxes: loadTeamBoxLines(PRIOR_SEASON) }),
};

export function buildSharedFile<K extends SharedKey>(key: K): SharedFiles[K] {
  return sharedBuilders[key]();
}

/** Every night of the season, in order. */
export function studioNights(): string[] {
  return [...new Set(loadRealGames(DEFAULT_SEASON).map((game) => game.date))].sort();
}

export function nbaGameKey(date: string, gameId: string): GameTapeKey {
  return `game/${date}/${gameId}`;
}

function nbaGameId(away: string, home: string): string {
  return `${away.toLowerCase()}-${home.toLowerCase()}`;
}

/** Saved play-by-play. A missing file is no tapes, never a made-up empty game. */
export function readNbaPlayTapes(): SavedPlayGame[] {
  try {
    const parsed = JSON.parse(readFileSync(resolve(nbaDir(), "real-plays.json"), "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedPlayGame[]) : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

function tapeKey(game: { date: string; away: string; home: string }): string {
  return `${game.date}|${game.away}|${game.home}`;
}

/** A live or final game can pack a tape. A scheduled or postponed game cannot. */
function nbaTapePackable(status: Game["status"]): boolean {
  return status === "live" || status === "final";
}

/** Live and final games that saved plays. A scheduled game is left out. */
export function nbaGameTapeKeys(tapes: readonly SavedPlayGame[] = readNbaPlayTapes()): { date: string; gameId: string }[] {
  const saved = new Map(tapes.filter((row) => row.plays.length > 0).map((row) => [tapeKey(row), row]));
  const keys: { date: string; gameId: string }[] = [];
  for (const game of loadRealGames(DEFAULT_SEASON)) {
    if (!nbaTapePackable(game.status)) continue;
    const tape = saved.get(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`);
    if (!tape) continue;
    keys.push({ date: game.date, gameId: game.id });
  }
  return keys;
}

/** One live or final game's tape, or null when this game has none to pack. */
export function buildNbaGameTape(date: string, gameId: string, tapes: readonly SavedPlayGame[] = readNbaPlayTapes()): NbaGameTape | null {
  const game = loadRealGames(DEFAULT_SEASON).find((row) => row.date === date && row.id === gameId);
  if (!game || !nbaTapePackable(game.status)) return null;
  const tape = tapes.find((row) => row.date === date && nbaGameId(row.away, row.home) === gameId && row.plays.length > 0);
  if (!tape) return null;
  return { gameId, date, away: game.away.team.abbr, home: game.home.team.abbr, plays: tape.plays };
}
