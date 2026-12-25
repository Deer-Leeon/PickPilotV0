import type { Game } from "@/data/types";
import type { LiveRosters } from "./liveSummary";
import type { LivePlay, MockupLive } from "./mockupLive";

/** One saved play. Extra tape fields, such as participant ids, are ignored. */
export interface NbaGameLivePlay {
  order: number;
  type: string;
  text: string;
  homeScore: number | null;
  awayScore: number | null;
  period: number;
  clock: string | null;
  scoring: boolean;
  shooting: boolean;
  scoreValue: number | null;
  pointsAttempted: number | null;
  team: string | null;
  x: number | null;
  y: number | null;
  names: readonly string[];
}

/** The lineup saved for the game. Only `actual` names the starters. */
export interface NbaGameLiveLineup {
  source: "actual" | "projected";
  awayPlayers: readonly { name: string; starter: boolean }[];
  homePlayers: readonly { name: string; starter: boolean }[];
}

function toLivePlay(play: NbaGameLivePlay): LivePlay {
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
    names: [...play.names],
  };
}

function isFreeThrow(play: LivePlay): boolean {
  return /^Free Throw/.test(play.type) || play.type === "MadeFreeThrow";
}

/** True only when a field goal kept both court coordinates. */
function spotsSaved(plays: readonly LivePlay[]): boolean {
  return plays.some((play) => play.shooting && !isFreeThrow(play) && play.x !== null && play.y !== null);
}

function playedRosters(lineup: NbaGameLiveLineup | null): LiveRosters | null {
  if (!lineup || lineup.source !== "actual") return null;
  const entries = (players: NbaGameLiveLineup["awayPlayers"]) => players.map((player) => ({ name: player.name, starter: player.starter }));
  return { away: entries(lineup.awayPlayers), home: entries(lineup.homePlayers) };
}

/**
 * One NBA final as the Game card reads it. A scheduled or live game is null.
 * Missing plays, spots, or a played lineup stay missing: nothing is invented.
 */
export function nbaGameLive(game: Game, plays: readonly NbaGameLivePlay[] | null, lineup: NbaGameLiveLineup | null): MockupLive | null {
  if (game.status !== "final") return null;
  const base = {
    playerId: "",
    playerName: "",
    teamAbbr: game.away.team.abbr,
    periods: "quarters" as const,
    headshots: [] as const,
    game: { date: game.date, away: game.away.team, home: game.home.team },
  };
  if (!plays || plays.length === 0) {
    return { ...base, plays: null, missing: "no-plays", spotsSaved: false, rosters: null };
  }
  const live = plays.map(toLivePlay);
  return { ...base, plays: live, missing: null, spotsSaved: spotsSaved(live), rosters: playedRosters(lineup) };
}
