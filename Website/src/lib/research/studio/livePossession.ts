import { playheadOrder, playsThrough, type LivePlay } from "./mockupLive";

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
  return /turnover/i.test(play.type) || play.type === "Offensive Foul" || play.type === "Offensive Charge";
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
