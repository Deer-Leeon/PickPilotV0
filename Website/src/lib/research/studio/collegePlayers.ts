import type { Game, Team } from "@/data/types";
import { average, round1, takeSample, type SampleWindow } from "@/lib/research/sample";
import { collegeEspn } from "./collegeClub";

/** One saved college box row the Players page reads. A missing figure stays null. */
export interface CollegePlayerBox {
  gameId: string;
  date: string;
  team: string;
  playerId: string;
  name: string;
  position: string;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  fg3m: number | null;
  fgm: number | null;
  fga: number | null;
  starter: boolean | null;
}

/** A player on the college Players roster. Headshots stay initials. */
export interface CollegeRosterPlayer {
  id: string;
  name: string;
  position: string;
  teamId: string;
  headshotKey: null;
}

/** One game the player played. A missed game is not here. */
export interface CollegePlayerLogGame {
  id: string;
  date: string;
  opponentAbbr: string;
  /** The opponent's logo, drawn on the college chart. */
  opponentLogoKey?: string | null;
  isHome: boolean;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  fg3m: number | null;
  fgm: number | null;
  fga: number | null;
  starter: boolean | null;
}

/** Per-game averages over a sample. A blank figure is left out of that stat. Zero games is null, never 0. */
export interface CollegePlayerAverages {
  games: number;
  min: number | null;
  pts: number | null;
  reb: number | null;
  ast: number | null;
  fg3m: number | null;
}

export function collegeStudioPlayerId(playerId: string): string {
  return playerId.startsWith("cbb-") ? playerId : `cbb-${playerId}`;
}

export function collegeEspnPlayerId(playerId: string): string {
  return playerId.replace(/^cbb-/, "");
}

function played(row: Pick<CollegePlayerBox, "min">): boolean {
  return row.min !== null && row.min > 0;
}

function latestRow(rows: readonly CollegePlayerBox[]): CollegePlayerBox {
  return [...rows].sort((a, b) => b.date.localeCompare(a.date) || b.gameId.localeCompare(a.gameId))[0]!;
}

function rosterFromRows(team: Team, rows: readonly CollegePlayerBox[]): CollegeRosterPlayer[] {
  const byPlayer = new Map<string, CollegePlayerBox[]>();
  for (const row of rows) {
    if (!played(row)) continue;
    const list = byPlayer.get(row.playerId);
    if (list) list.push(row);
    else byPlayer.set(row.playerId, [row]);
  }
  return [...byPlayer.values()]
    .map((list) => {
      const row = latestRow(list);
      return {
        id: collegeStudioPlayerId(row.playerId),
        name: row.name,
        position: row.position,
        teamId: team.id,
        headshotKey: null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

/**
 * Who is on one club's roster for this game.
 * A final lists who played in that box. A scheduled or live game lists who
 * has already played in the club's saved boxes. A club with no box is empty.
 */
export function collegeClubRoster(team: Team, game: Game, logs: readonly CollegePlayerBox[] | null): CollegeRosterPlayer[] {
  if (!logs) return [];
  const espn = collegeEspn(team);
  const club = logs.filter((row) => row.team === espn);
  if (game.status === "final") return rosterFromRows(team, club.filter((row) => row.date === game.date));
  return rosterFromRows(team, club);
}

/** Both clubs' rosters for the selected game. */
export function collegeGameRoster(
  game: Game,
  awayLogs: readonly CollegePlayerBox[] | null,
  homeLogs: readonly CollegePlayerBox[] | null,
): { away: CollegeRosterPlayer[]; home: CollegeRosterPlayer[] } {
  return {
    away: collegeClubRoster(game.away.team, game, awayLogs),
    home: collegeClubRoster(game.home.team, game, homeLogs),
  };
}

function clubGames(team: Team, schedule: readonly Game[]): Map<string, Game> {
  const byDate = new Map<string, Game>();
  for (const game of schedule) {
    if (game.away.team.id === team.id || game.home.team.id === team.id) byDate.set(game.date, game);
  }
  return byDate;
}

/**
 * Games this player played, oldest first. A missed game, a blank minute, and
 * a row with no matching schedule game stay out.
 */
export function collegePlayerLog(
  playerId: string,
  team: Team,
  logs: readonly CollegePlayerBox[] | null,
  schedule: readonly Game[],
): CollegePlayerLogGame[] {
  if (!logs) return [];
  const espnPlayer = collegeEspnPlayerId(playerId);
  const espnTeam = collegeEspn(team);
  const byDate = clubGames(team, schedule);
  const games: CollegePlayerLogGame[] = [];
  for (const row of logs) {
    if (row.playerId !== espnPlayer || row.team !== espnTeam || !played(row)) continue;
    const game = byDate.get(row.date);
    if (!game) continue;
    const isHome = game.home.team.id === team.id;
    const opponent = isHome ? game.away.team : game.home.team;
    games.push({
      id: game.id,
      date: row.date,
      opponentAbbr: opponent.abbr,
      opponentLogoKey: opponent.logoKey,
      isHome,
      min: row.min,
      pts: row.pts,
      reb: row.reb,
      ast: row.ast,
      fg3m: row.fg3m,
      fgm: row.fgm,
      fga: row.fga,
      starter: row.starter,
    });
  }
  return games.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

function meanOf(games: readonly CollegePlayerLogGame[], key: "min" | "pts" | "reb" | "ast" | "fg3m"): number | null {
  const values = games.flatMap((game) => (game[key] === null ? [] : [game[key]]));
  const mean = average(values);
  return mean === null ? null : round1(mean);
}

/** Last 5, last 10 or season averages. An empty sample is blank, never 0. */
export function collegePlayerAverages(log: readonly CollegePlayerLogGame[], window: SampleWindow): CollegePlayerAverages {
  const games = takeSample(log, window);
  return {
    games: games.length,
    min: meanOf(games, "min"),
    pts: meanOf(games, "pts"),
    reb: meanOf(games, "reb"),
    ast: meanOf(games, "ast"),
    fg3m: meanOf(games, "fg3m"),
  };
}

/** The first game on the night with a saved box, otherwise the night's first game. */
export function collegeDefaultGame(night: readonly Game[], boxed: ReadonlySet<string>): Game | null {
  const ordered = [...night].sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
  return ordered.find((game) => boxed.has(game.away.team.id) || boxed.has(game.home.team.id)) ?? ordered[0] ?? null;
}

function latestFinalRows(team: Team, logs: readonly CollegePlayerBox[] | null): CollegePlayerBox[] {
  if (!logs) return [];
  const espn = collegeEspn(team);
  const playedRows = logs.filter((row) => row.team === espn && played(row));
  const latest = [...playedRows].map((row) => row.date).sort().at(-1);
  return latest ? playedRows.filter((row) => row.date === latest) : [];
}

/**
 * The player to open when the address names none: most minutes in the chosen
 * club's latest saved final, then name. Home if that club has a roster.
 */
export function collegeDefaultPlayer(
  game: Game,
  roster: { away: readonly CollegeRosterPlayer[]; home: readonly CollegeRosterPlayer[] },
  awayLogs: readonly CollegePlayerBox[] | null,
  homeLogs: readonly CollegePlayerBox[] | null,
): CollegeRosterPlayer | null {
  const homeFirst = roster.home.length > 0;
  const club = homeFirst ? game.home.team : roster.away.length > 0 ? game.away.team : null;
  if (!club) return null;
  const side = homeFirst ? roster.home : roster.away;
  const logs = homeFirst ? homeLogs : awayLogs;
  const latest = latestFinalRows(club, logs).sort((a, b) => (b.min ?? -1) - (a.min ?? -1) || a.name.localeCompare(b.name));
  const pick = latest[0];
  if (!pick) return side[0] ?? null;
  return side.find((player) => player.id === collegeStudioPlayerId(pick.playerId)) ?? side[0] ?? null;
}

/** A named player on either club's saved box, even if he sat the selected final. */
export function collegeFindPlayer(
  playerId: string,
  game: Game,
  awayLogs: readonly CollegePlayerBox[] | null,
  homeLogs: readonly CollegePlayerBox[] | null,
): { player: CollegeRosterPlayer; team: Team; logs: readonly CollegePlayerBox[] } | null {
  const espn = collegeEspnPlayerId(playerId);
  const sides: { team: Team; logs: readonly CollegePlayerBox[] | null }[] = [
    { team: game.away.team, logs: awayLogs },
    { team: game.home.team, logs: homeLogs },
  ];
  for (const side of sides) {
    if (!side.logs) continue;
    const rows = side.logs.filter((row) => row.playerId === espn && row.team === collegeEspn(side.team));
    if (rows.length === 0) continue;
    const row = latestRow(rows);
    return {
      player: {
        id: collegeStudioPlayerId(row.playerId),
        name: row.name,
        position: row.position,
        teamId: side.team.id,
        headshotKey: null,
      },
      team: side.team,
      logs: side.logs,
    };
  }
  return null;
}

/** Clubs that have at least one player in the packed search list, which is built from saved boxes. */
export function collegeBoxedTeams(players: readonly { teamId: string }[]): Set<string> {
  return new Set(players.map((player) => player.teamId));
}
