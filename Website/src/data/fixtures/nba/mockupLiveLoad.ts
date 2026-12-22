import type { LiveRosters } from "@/lib/research/studio/liveSummary";
import type { LivePlay, MockupLive } from "@/lib/research/studio/mockupLive";
import { loadRealGames } from "./realSchedule";
import { loadMockupCast } from "./realMatchupLoad";
import { headshotFor } from "./headshots";
import { NBA_TEAMS } from "./teams";
import savedLineups from "./real-lineups.json";
import savedPlays from "./real-plays.json";
import type { SavedLineup } from "./realGoat";
import type { SavedPlay, SavedPlayGame } from "./realPlays";

export type { MockupLive };

function toLivePlay(play: SavedPlay): LivePlay {
  return {
    order: play.order,
    type: play.type,
    text: play.text,
    homeScore: play.homeScore,
    awayScore: play.awayScore,
    period: play.period,
    clock: play.clock,
    scoring: play.scoring,
    shooting: play.shooting,
    scoreValue: play.scoreValue,
    pointsAttempted: play.pointsAttempted,
    team: play.team,
    x: play.x,
    y: play.y,
    names: play.names,
  };
}

function latestFinal(teamAbbr: string) {
  const games = loadRealGames().filter(
    (game) => game.status === "final" && (game.away.team.abbr === teamAbbr || game.home.team.abbr === teamAbbr),
  );
  return [...games].sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt))[0] ?? null;
}

/** The lineup the game was actually played with. A projection never names a played game's starters. */
function playedRosters(lineups: ReadonlyMap<string, SavedLineup>, key: string): LiveRosters | null {
  const lineup = lineups.get(key);
  if (!lineup || lineup.source !== "actual") return null;
  const entries = (players: SavedLineup["awayPlayers"]) => players.map((player) => ({ name: player.name, starter: player.starter }));
  return { away: entries(lineup.awayPlayers), home: entries(lineup.homePlayers) };
}

/** Each saved lineup name and his headshot key. Empty when the lineup was not the one the game was played with. */
function playedHeadshots(lineups: ReadonlyMap<string, SavedLineup>, key: string): { name: string; headshotKey: string | null }[] {
  const lineup = lineups.get(key);
  if (!lineup || lineup.source !== "actual") return [];
  return [...lineup.awayPlayers, ...lineup.homePlayers].map((player) => ({ name: player.name, headshotKey: headshotFor(player.playerId, player.name) }));
}

/**
 * Each gallery player's club and that club's most recent final, with the
 * saved play-by-play and the lineup that names its starters. Two players whose
 * clubs last played each other share the tape. The page does not call a vendor.
 */
export function loadMockupLive(): MockupLive[] {
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  const tapes = new Map((savedPlays as SavedPlayGame[]).map((row) => [`${row.date}|${row.away}|${row.home}`, row]));
  const lineups = new Map((savedLineups as SavedLineup[]).map((row) => [`${row.date}|${row.away}|${row.home}`, row]));
  return loadMockupCast().map((player): MockupLive => {
    const team = teams.get(player.teamAbbr);
    const game = team ? latestFinal(player.teamAbbr) : null;
    const base = { playerId: player.id, playerName: player.name, teamAbbr: player.teamAbbr, periods: "quarters" as const, spotsSaved: true, headshots: [] as const };
    if (!game || !team) return { ...base, game: null, plays: null, missing: "no-game", rosters: null };
    const key = `${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`;
    const saved = tapes.get(key);
    const liveGame = { date: game.date, away: game.away.team, home: game.home.team };
    if (!saved || saved.plays.length === 0) return { ...base, game: liveGame, plays: null, missing: "no-plays", rosters: null };
    return { ...base, game: liveGame, plays: saved.plays.map(toLivePlay), missing: null, rosters: playedRosters(lineups, key), headshots: playedHeadshots(lineups, key) };
  });
}
