import { namesMatch, playNamesPlayer, playShotResult, type LivePlay, type ShotClubs, type ShotView } from "./mockupLive";

export type PlayLogKind = "all" | "makes" | "misses" | "scoring" | "rebounds";

const SYNONYMS: Record<string, readonly string[]> = {
  "3": ["three", "3pt"],
  "3pt": ["three", "3"],
  three: ["3", "3pt"],
  trey: ["three", "3"],
  board: ["rebound"],
  boards: ["rebound"],
  reb: ["rebound"],
  dime: ["assist"],
  ast: ["assist"],
  stl: ["steal"],
  blk: ["block"],
  tov: ["turnover"],
  ft: ["free throw"],
};

function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function initials(name: string): string {
  return fold(name)
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0] ?? "")
    .join("");
}

function haystack(play: LivePlay): string {
  return fold([play.text, play.type, play.team ?? "", ...play.names].join(" "));
}

function wordsOf(hay: string): string[] {
  return hay.split(" ").filter(Boolean);
}

function phraseHits(hay: string, phrase: string): boolean {
  if (!phrase) return false;
  if (phrase.includes(" ")) return ` ${hay} `.includes(` ${phrase} `);
  return wordsOf(hay).some((word) => word === phrase || (phrase.length >= 2 && word.startsWith(phrase)));
}

function tokenHits(token: string, hay: string, play: LivePlay): boolean {
  if (phraseHits(hay, token)) return true;
  if ((SYNONYMS[token] ?? []).some((alias) => phraseHits(hay, alias))) return true;
  return play.names.some((name) => namesMatch(name, token) || initials(name) === token);
}

/** True when the play is the chosen kind. All keeps every play. */
export function playMatchesKind(play: LivePlay, kind: PlayLogKind): boolean {
  if (kind === "all") return true;
  if (kind === "scoring") return play.scoring;
  if (kind === "rebounds") return /Rebound/.test(play.type);
  const result = playShotResult(play);
  return kind === "makes" ? result === "make" : result === "miss";
}

/**
 * True when every word in the query hits the play. A last name, initials,
 * a synonym such as "board" for a rebound, or the play text all count.
 * An empty query keeps the play.
 */
export function playMatchesQuery(play: LivePlay, query: string): boolean {
  const tokens = fold(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return true;
  const hay = haystack(play);
  return tokens.every((token) => tokenHits(token, hay, play));
}

/**
 * True when the play belongs to the shot-chart view. Both keeps every play.
 * A club keeps that club's plays. Him keeps plays that name the player.
 * A play with no club stays out of a club view.
 */
export function playMatchesView(
  play: LivePlay,
  view: ShotView,
  playerName: string,
  clubs: ShotClubs,
): boolean {
  if (view === "both") return true;
  if (view === "him") return playerName.length > 0 && playNamesPlayer(play, playerName);
  if (view === "away") return play.team === clubs.away;
  if (view === "home") return play.team === clubs.home;
  return false;
}

/** Kind and search together, in the order the caller passed. */
export function filterPlayLog(plays: readonly LivePlay[], kind: PlayLogKind, query: string): LivePlay[] {
  return plays.filter((play) => playMatchesKind(play, kind) && playMatchesQuery(play, query));
}
