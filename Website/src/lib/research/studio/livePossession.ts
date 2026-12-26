import { playheadOrder, playsThrough, scoreAt, type LivePlay, type LiveScore } from "./mockupLive";

export type PossessionSide = "away" | "home";

function sideOf(abbr: string | null, away: string, home: string): PossessionSide | null {
  if (abbr === away) return "away";
  if (abbr === home) return "home";
  return null;
}

function other(side: PossessionSide): PossessionSide {
  return side === "away" ? "home" : "away";
}

function made(play: LivePlay): boolean {
  return play.scoring || /\bmakes\b/i.test(play.text);
}

function isFreeThrow(play: LivePlay): boolean {
  return /^Free Throw/.test(play.type) || play.type === "MadeFreeThrow";
}

function technicalFreeThrow(play: LivePlay): boolean {
  return /technical/i.test(play.type);
}

/** True for the last free throw of a trip, such as 2 of 2. A technical stays out. */
function lastFreeThrow(play: LivePlay): boolean {
  if (!isFreeThrow(play) || technicalFreeThrow(play)) return false;
  const match = /(\d+)\s+of\s+(\d+)/i.exec(`${play.type} ${play.text}`);
  return match ? match[1] === match[2] : false;
}

function turnover(play: LivePlay): boolean {
  return (
    /turnover|traveling|bad pass|lost ball|shot clock|out of bounds|offensive goaltending/i.test(play.type) ||
    /turnover|traveling/i.test(play.text) ||
    play.type === "Offensive Foul" ||
    play.type === "Offensive Charge"
  );
}

function gainerName(play: LivePlay): string | null {
  const named = /\(([^)]+)\s+gains possession\)/i.exec(play.text);
  return named?.[1]?.trim() || null;
}

function clubForName(name: string, plays: readonly LivePlay[], away: string, home: string): PossessionSide | null {
  const needle = name.toLowerCase();
  for (const play of plays) {
    if (!play.names.some((entry) => entry.toLowerCase() === needle)) continue;
    const side = sideOf(play.team, away, home);
    if (side) return side;
  }
  return null;
}

function apply(play: LivePlay, holder: PossessionSide | null, away: string, home: string, plays: readonly LivePlay[]): PossessionSide | null {
  const team = sideOf(play.team, away, home);
  if (/jump\s*ball/i.test(play.type) || /jump ball/i.test(play.text)) {
    const name = gainerName(play);
    if (!name) return holder;
    return clubForName(name, plays, away, home) ?? (play.names.at(-1)?.toLowerCase() === name.toLowerCase() ? team : holder);
  }
  if (/defensive rebound/i.test(play.type) || play.type === "Steal") return team ?? holder;
  if (/offensive rebound/i.test(play.type)) return team ?? holder;
  if (turnover(play)) return team ? other(team) : holder;
  if (play.shooting && !isFreeThrow(play)) {
    if (!team) return holder;
    return made(play) ? other(team) : team;
  }
  if (isFreeThrow(play)) {
    if (!team) return holder;
    if (lastFreeThrow(play) && made(play)) return other(team);
    return team;
  }
  return holder;
}

/**
 * Which club has the ball as of this playhead. Walks the saved tape. A play
 * that does not decide it keeps the last known club. Null when none is known.
 */
export function possessionAt(plays: readonly LivePlay[], order: number | null, away: string, home: string): PossessionSide | null {
  const head = playheadOrder(plays, order);
  if (head === null) return null;
  let holder: PossessionSide | null = null;
  for (const play of playsThrough(plays, head)) holder = apply(play, holder, away, home, plays);
  return holder;
}

function scored(score: LiveScore | null | undefined): score is LiveScore & { away: number; home: number } {
  return score != null && score.away !== null && score.home !== null;
}

function freeThrowTrip(play: LivePlay): { n: number; m: number } | null {
  if (!isFreeThrow(play) || technicalFreeThrow(play)) return null;
  const match = /(\d+)\s+of\s+(\d+)/i.exec(`${play.type} ${play.text}`);
  return match ? { n: Number(match[1]), m: Number(match[2]) } : null;
}

/** After one board point, the scoring club is at the line unless that point finished the trip. */
function afterOnePoint(scorer: PossessionSide, plays: readonly LivePlay[]): PossessionSide {
  const last = plays[plays.length - 1];
  const trip = last ? freeThrowTrip(last) : null;
  if (trip && trip.n < trip.m && trip.n + 1 === trip.m) return other(scorer);
  return scorer;
}

/**
 * Who has the ball for the headline. The scoreboard can arrive before the
 * tape, so a board that is ahead of the last saved play moves possession with
 * that score: a basket of 2 or 3 gives the ball to the other club, and a
 * single point keeps the scoring club at the line unless it finished the trip.
 */
export function possessionAfterBoard(
  plays: readonly LivePlay[],
  board: LiveScore | null | undefined,
  away: string,
  home: string,
): PossessionSide | null {
  const holder = possessionAt(plays, null, away, home);
  const tape = scoreAt(plays, null);
  if (!scored(tape) || !scored(board)) return holder;
  const awayGain = board.away - tape.away;
  const homeGain = board.home - tape.home;
  if (awayGain <= 0 && homeGain <= 0) return holder;
  if (awayGain > 0 && homeGain > 0) return holder;
  if (awayGain >= 2) return "home";
  if (homeGain >= 2) return "away";
  if (awayGain === 1) return afterOnePoint("away", plays);
  if (homeGain === 1) return afterOnePoint("home", plays);
  return holder;
}
