import type { SearchPlayer } from "@/lib/search/catalog";
import { packGames, packShellSeason, type PackedGames } from "@/lib/shellSeason";
import { clubRecords } from "@/lib/slateTeams";
import { cbbGameId, cbbGames, cbbTeam } from "../cbbSchedule";
import type { SavedCbb } from "../savedCbbLoad";
import type { SavedCbbPlayerGame, SavedCbbPlayGame, SavedCbbPoll, SavedCbbProp } from "../fixtures/cbb/savedCbb";
import type { LeaderRow } from "../types";
import type { SearchFile, ShellFile } from "../studioFiles/format";
import { enrichCbbPlays } from "@/lib/research/studio/collegeTape";
import { buildCollegeLeaders } from "@/lib/research/studio/collegeLeaders";
import { collegeScored } from "@/lib/research/studio/collegeClub";
import { collegeGameTotal, type CollegeBoxRow, type CollegeClubGameTotal } from "@/lib/research/studio/collegeLineups";

/** The college pack a deploy carries, beside the NBA `.studio-files`. */
export const CBB_STUDIO_PACK_DIR = ".studio-files-cbb";

export const CBB_SHARED_KEYS = ["shell", "search", "season", "polls", "club-totals"] as const;
export type CbbSharedKey = (typeof CBB_SHARED_KEYS)[number];

export interface CbbPollsFile {
  polls: SavedCbbPoll[];
}

/** Every scored D-I club-game: scores, and box totals when that club saved a box. */
export interface CbbClubTotalsFile {
  games: CollegeClubGameTotal[];
}

/** One club's saved box rows. A club with no saved box is absent from the pack. */
export interface CbbClubFile {
  teamId: string;
  logs: SavedCbbPlayerGame[];
}

/** One final's halves and plays. A scheduled game has no tape. */
export interface CbbGameTape {
  gameId: string;
  date: string;
  awayHalves: number[] | null;
  homeHalves: number[] | null;
  plays: SavedCbbPlayGame["plays"];
}

/** One night's matched college props. A night with none packs an empty list. */
export interface CbbPropsFile {
  date: string;
  props: SavedCbbProp[];
}

/** One night's college Leaders rows. */
export interface CbbLeadersFile {
  date: string;
  rows: LeaderRow[];
}

export interface CbbSharedFiles {
  shell: ShellFile;
  search: SearchFile;
  season: PackedGames;
  polls: CbbPollsFile;
  "club-totals": CbbClubTotalsFile;
}

export function cbbClubKey(teamId: string): string {
  return `club/${teamId}`;
}

export function cbbGameKey(date: string, gameId: string): string {
  return `game/${date}/${gameId}`;
}

export function cbbPropsKey(date: string): string {
  return `props/${date}`;
}

export function cbbLeadersKey(date: string): string {
  return `leaders/${date}`;
}

/** Nights that have at least one saved college prop. */
export function cbbPlayerNights(saved: SavedCbb): string[] {
  return [...new Set(saved.props.map((row) => row.date))].sort();
}

/** Every slate night, so a night with no props still packs an empty list. */
export function cbbSlateNights(saved: SavedCbb): string[] {
  return [...new Set(saved.games.map((game) => game.date))].sort();
}

export function buildCbbPropsFile(saved: SavedCbb, date: string): CbbPropsFile {
  return { date, props: saved.props.filter((row) => row.date === date) };
}

export function buildCbbLeadersFile(saved: SavedCbb, date: string): CbbLeadersFile {
  return { date, rows: buildCollegeLeaders(saved, date, gamesOf(saved)) };
}

function gamesOf(saved: SavedCbb) {
  return cbbGames(saved);
}

function searchPlayers(saved: SavedCbb): SearchPlayer[] {
  const seen = new Map<string, { name: string; team: string; position: string; date: string }>();
  for (const row of saved.logs) {
    const have = seen.get(row.playerId);
    if (!have || row.date > have.date) seen.set(row.playerId, { name: row.name, team: row.team, position: row.position, date: row.date });
  }
  const players: SearchPlayer[] = [];
  for (const [id, row] of seen) {
    players.push({
      id: `cbb-${id}`,
      name: row.name,
      teamId: `cbb-${row.team}`,
      position: row.position,
      headshotKey: null,
    });
  }
  players.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return players;
}

/** The college files Studio reads, worked out from a save that has already dropped plays. */
export function buildCbbSharedFile<K extends CbbSharedKey>(saved: SavedCbb, key: K): CbbSharedFiles[K] {
  const games = gamesOf(saved);
  const builders: { [P in CbbSharedKey]: () => CbbSharedFiles[P] } = {
    shell: () => ({
      season: packShellSeason(games),
      records: clubRecords(
        games.map((game) => ({
          status: game.status,
          away: { id: game.away.team.id, score: game.away.score ?? null },
          home: { id: game.home.team.id, score: game.home.score ?? null },
        })),
      ),
      playerNights: cbbPlayerNights(saved),
    }),
    search: () => ({ players: searchPlayers(saved), trends: [] }),
    season: () => packGames(games),
    polls: () => ({ polls: saved.polls }),
    "club-totals": () => buildCbbClubTotals(saved),
  };
  return builders[key]();
}

function asBox(row: SavedCbbPlayerGame): CollegeBoxRow {
  return {
    gameId: row.gameId,
    playerId: row.playerId,
    name: row.name,
    position: row.position,
    min: row.min,
    pts: row.pts,
    reb: row.reb,
    ast: row.ast,
    fg3m: row.fg3m,
    starter: row.starter,
  };
}

/**
 * Club-game totals for every scored D-I final. Scores come from the save.
 * Rebounds, assists and threes stay null when that club has no usable box
 * on that date.
 */
export function buildCbbClubTotals(saved: SavedCbb): CbbClubTotalsFile {
  const byClubDate = new Map<string, CollegeBoxRow[]>();
  for (const row of saved.logs) {
    const key = `${row.team}|${row.date}`;
    const list = byClubDate.get(key);
    if (list) list.push(asBox(row));
    else byClubDate.set(key, [asBox(row)]);
  }
  const games: CollegeClubGameTotal[] = [];
  for (const game of gamesOf(saved)) {
    if (!collegeScored(game)) continue;
    for (const side of ["away", "home"] as const) {
      const team = game[side].team;
      const opponent = game[side === "away" ? "home" : "away"];
      const box = byClubDate.get(`${team.id.replace(/^cbb-/, "")}|${game.date}`) ?? [];
      games.push({
        teamId: team.id,
        gameId: game.id,
        date: game.date,
        startsAt: game.startsAt,
        opponentAbbr: opponent.team.abbr,
        score: game[side].score,
        opponentScore: opponent.score,
        reb: collegeGameTotal(box, "reb"),
        ast: collegeGameTotal(box, "ast"),
        fg3m: collegeGameTotal(box, "fg3m"),
      });
    }
  }
  return { games };
}

/** Studio team ids that have at least one saved box row. */
export function cbbClubIds(saved: SavedCbb): string[] {
  const ids = new Set<string>();
  for (const row of saved.logs) ids.add(`cbb-${row.team}`);
  return [...ids].sort();
}

/** That club's box rows, or null when the save has none. */
export function buildCbbClubFile(saved: SavedCbb, teamId: string): CbbClubFile | null {
  const espn = teamId.replace(/^cbb-/, "");
  const logs = saved.logs.filter((row) => row.team === espn);
  if (logs.length === 0) return null;
  return { teamId, logs };
}

function studioTeams(saved: SavedCbb) {
  return new Map(saved.teams.map((row) => [row.id, cbbTeam(row)]));
}

/** Finals that saved halves or plays. A scheduled game is left out. */
export function cbbGameTapeKeys(saved: SavedCbb): { date: string; gameId: string }[] {
  const teams = studioTeams(saved);
  const plays = new Map(saved.plays.map((row) => [row.gameId, row]));
  const keys: { date: string; gameId: string }[] = [];
  for (const game of saved.games) {
    if (game.status !== "final") continue;
    const tape = plays.get(game.id);
    const hasHalves = (game.awayHalves?.length ?? 0) > 0 || (game.homeHalves?.length ?? 0) > 0;
    if (!tape && !hasHalves) continue;
    keys.push({ date: game.date, gameId: cbbGameId(game, teams) });
  }
  return keys;
}

/** One final's tape, or null when this game is not a packed final. */
export function buildCbbGameTape(saved: SavedCbb, date: string, gameId: string): CbbGameTape | null {
  const teams = studioTeams(saved);
  const game = saved.games.find((row) => row.date === date && cbbGameId(row, teams) === gameId);
  if (!game || game.status !== "final") return null;
  const tape = saved.plays.find((row) => row.gameId === game.id);
  const hasHalves = (game.awayHalves?.length ?? 0) > 0 || (game.homeHalves?.length ?? 0) > 0;
  if (!tape && !hasHalves) return null;
  const roster = saved.logs.filter((row) => row.gameId === game.id).map((row) => row.name);
  return {
    gameId,
    date,
    awayHalves: game.awayHalves,
    homeHalves: game.homeHalves,
    plays: enrichCbbPlays(tape?.plays ?? [], roster),
  };
}
