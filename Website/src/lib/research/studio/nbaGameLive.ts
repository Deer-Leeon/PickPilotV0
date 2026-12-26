import type { Game, GameRosters, RealMatchupSource } from "@/data/types";
import type { LiveRosters } from "./liveSummary";
import { liveBoardScore, scoreAt, type LivePlay, type MockupLive } from "./mockupLive";
import { namesInPlayText } from "./playTextNames";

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

function named(names: readonly string[]): boolean {
  return names.some((name) => name.trim());
}

function toLivePlay(play: NbaGameLivePlay, roster: readonly string[] | null): LivePlay {
  const names = named(play.names) || !roster ? [...play.names] : namesInPlayText(play.text, roster);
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
    names,
  };
}

function isFreeThrow(play: LivePlay): boolean {
  return /^Free Throw/.test(play.type) || play.type === "MadeFreeThrow";
}

/** True only when a field goal kept both court coordinates. */
function spotsSaved(plays: readonly LivePlay[]): boolean {
  return plays.some((play) => play.shooting && !isFreeThrow(play) && play.x !== null && play.y !== null);
}

/** The saved lineup as the Game card reads it. Null when none was saved. */
export function nbaGameLiveLineupFromSource(source: Pick<RealMatchupSource, "lineupSource" | "rosters"> | null): NbaGameLiveLineup | null {
  if (!source?.lineupSource) return null;
  const entries = (roster: GameRosters["away"]) =>
    [...roster.starters, ...roster.bench].map((entry) => ({ name: entry.player.name, starter: entry.player.role === "starter" }));
  return { source: source.lineupSource, awayPlayers: entries(source.rosters.away), homePlayers: entries(source.rosters.home) };
}

function playedRosters(lineup: NbaGameLiveLineup | null): LiveRosters | null {
  if (!lineup || lineup.source !== "actual") return null;
  const entries = (players: NbaGameLiveLineup["awayPlayers"]) => players.map((player) => ({ name: player.name, starter: player.starter }));
  return { away: entries(lineup.awayPlayers), home: entries(lineup.homePlayers) };
}

/**
 * One NBA live or final as the Game card reads it. A scheduled or postponed
 * game is null. Missing plays, spots, or a played lineup stay missing: nothing
 * is invented. A tape that left the names blank fills them from the played
 * lineup and the play text, so the box and the team assists can be counted.
 */
export function nbaGameLive(game: Game, plays: readonly NbaGameLivePlay[] | null, lineup: NbaGameLiveLineup | null): MockupLive | null {
  if (game.status !== "live" && game.status !== "final") return null;
  const base = {
    playerId: "",
    playerName: "",
    teamAbbr: game.away.team.abbr,
    periods: "quarters" as const,
    headshots: [] as const,
    status: game.status,
    game: { date: game.date, away: game.away.team, home: game.home.team },
    clock: game.status === "live" ? (game.liveClock ?? null) : null,
    score: { away: game.away.score ?? null, home: game.home.score ?? null },
  };
  if (!plays || plays.length === 0) {
    return { ...base, plays: null, missing: "no-plays", spotsSaved: false, rosters: null };
  }
  const rosters = playedRosters(lineup);
  const roster = rosters ? [...rosters.away, ...rosters.home].map((player) => player.name) : null;
  const live = plays.map((play) => toLivePlay(play, roster));
  const score = game.status === "live" ? liveBoardScore(scoreAt(live, null), base.score) : base.score;
  return { ...base, score, plays: live, missing: null, spotsSaved: spotsSaved(live), rosters };
}
