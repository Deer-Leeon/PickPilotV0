import type { Game, NightMatchup, PlayerResearch } from "@/data/types";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { mergePlayerResearch } from "./playerNightStore";

/** How many visited nights stay in memory. The oldest unused night is dropped. */
export const VISITED_NIGHT_LIMIT = 6;

/** The name a night has on a machine with no published files. */
const UNPUBLISHED = "saved";

/** A night the Players page already holds, with research for the players opened or warmed so far. */
export interface VisitedNight {
  date: string;
  /** The night's file name. Another name is newer data. */
  version: string;
  today: string;
  games: readonly Game[];
  matchups: readonly NightMatchup[];
  rows: readonly BoardRow[];
  research: Readonly<Record<string, PlayerResearch>>;
}

/** Oldest use first, so the first entry is the next to go. */
const nights = new Map<string, VisitedNight>();
const listeners = new Set<() => void>();
let versions: Readonly<Record<string, string>> = {};
/** The night on screen. It is never dropped from under the reader. */
let painted: string | null = null;

function notify() {
  for (const listener of listeners) listener();
}

function touch(night: VisitedNight) {
  nights.delete(night.date);
  nights.set(night.date, night);
}

/** The night's current file name, or null for a date that has no night. */
export function nightVersion(date: string): string | null {
  return versions[date] ?? (Object.keys(versions).length === 0 ? UNPUBLISHED : null);
}

function dropChanged() {
  let changed = false;
  for (const night of [...nights.values()]) {
    if (night.date === painted || nightVersion(night.date) === night.version) continue;
    nights.delete(night.date);
    changed = true;
  }
  if (changed) notify();
}

/** The names the layout just loaded. A held night stays while its name is the same, so a publish reloads only what changed. */
export function noteNightVersions(next: Readonly<Record<string, string>>): void {
  versions = next;
  dropChanged();
}

/** The night now on screen, or null once Players is closed. */
export function notePaintedNight(date: string | null): void {
  painted = date;
  dropChanged();
}

/**
 * Keep this night. The same version keeps the research already stored. A
 * version that is no longer the current one is not kept.
 */
export function rememberVisitedNight(entry: VisitedNight): void {
  if (nightVersion(entry.date) !== entry.version) return;
  const held = nights.get(entry.date);
  const previous = held?.version === entry.version ? held : undefined;
  const research = previous ? mergePlayerResearch(previous.research, Object.values(entry.research)) : entry.research;
  if (
    previous &&
    previous.today === entry.today &&
    previous.games === entry.games &&
    previous.matchups === entry.matchups &&
    previous.rows === entry.rows &&
    previous.research === research
  ) {
    touch(previous);
    return;
  }
  touch({ ...entry, research });
  const oldest = nights.keys().next();
  if (nights.size > VISITED_NIGHT_LIMIT && !oldest.done) nights.delete(oldest.value);
  notify();
}

/** The night held for this date, or null. Drawing it is what counts as a use. */
export function peekVisitedNight(date: string): VisitedNight | null {
  return nights.get(date) ?? null;
}

/** Add research onto a night already held at this version. A missing night is left alone. */
export function mergeVisitedResearch(date: string, version: string, incoming: readonly PlayerResearch[]): void {
  const current = nights.get(date);
  if (!current || current.version !== version) return;
  const research = mergePlayerResearch(current.research, incoming);
  if (research === current.research) return;
  nights.set(date, { ...current, research });
  notify();
}

/** Drop every visited night and version. */
export function clearVisitedNights(): void {
  nights.clear();
  versions = {};
  painted = null;
  notify();
}

/**
 * What a screen draws from the held nights, as one comparable value: which
 * night is held for this date and which of `ids` it has research for. Another
 * player or another night landing leaves it unchanged, so the screen stays put.
 */
export function visitedNightMark(date: string, ids: readonly string[]): string {
  const night = nights.get(date);
  if (!night) return "";
  return [night.version, ...ids.map((id) => (night.research[id] ? "1" : "0"))].join("|");
}

/** Tell a screen the cache changed. */
export function subscribeVisitedNights(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
