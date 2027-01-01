import { createHash } from "node:crypto";
import type { SavedPlayGame } from "../fixtures/nba/realPlays";
import type { SavedNba } from "../savedNba";
import { readNbaPlayTapes } from "./build";
import { NIGHT_KINDS, STUDIO_FILES_FORMAT, type StudioManifest } from "./format";

/** Days after today that a new result, injury or average can change. */
export const WINDOW_DAYS = 7;

/** What a night's files were built from, so an unchanged night is not built again. */
export interface NightInputs {
  /** Prices, props and lineups. They only change their own night. */
  own: string;
  /** Results, logs, shots and tracking. They also change the nights after. */
  played: string;
}

export interface PublishInputs {
  nights: Record<string, NightInputs>;
  /** Injuries, averages, standings and play-type defense. They change the coming week. */
  current: string;
  /** Saved play-by-play. A new tape rebuilds the game files. */
  plays: string;
}

/** Kept on the machine that publishes. */
export interface PublishState {
  format: number;
  inputs: PublishInputs | null;
  manifest: StudioManifest | null;
  /** Files Storage has, so a stopped upload carries on where it was. */
  uploaded: string[];
  /** Stored files nothing named at the last full pass. */
  unused: string[];
  /** When every night was last built, and when the whole save was last uploaded. */
  fullAt: number;
  /** The `PUBLISH_BUILD` of the last full pass. */
  build?: number;
  snapshotAt: number;
}

/**
 * Raise this when a file gains something every night needs, without changing
 * `STUDIO_FILES_FORMAT`. The updater's next hourly check then builds every night again.
 */
export const PUBLISH_BUILD = 7;

export const NEW_STATE: PublishState = { format: STUDIO_FILES_FORMAT, inputs: null, manifest: null, uploaded: [], unused: [], fullAt: 0, snapshotAt: 0 };

export function parsePublishState(text: string): PublishState {
  try {
    const parsed = JSON.parse(text) as PublishState;
    return parsed.format === STUDIO_FILES_FORMAT ? parsed : NEW_STATE;
  } catch {
    return NEW_STATE;
  }
}

function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

/** The saved tapes, named so a new or rewritten tape is noticed. */
export function nbaPlaysDigest(tapes: readonly SavedPlayGame[]): string {
  return digest(tapes);
}

export function publishInputs(saved: SavedNba, tapes: readonly SavedPlayGame[] = readNbaPlayTapes()): PublishInputs {
  const own = new Map<string, unknown[]>();
  const played = new Map<string, unknown[]>();
  const collect = (into: Map<string, unknown[]>, lists: readonly (readonly { date: string }[])[]) => {
    for (const list of lists) {
      for (const row of list) {
        const rows = into.get(row.date);
        if (rows) rows.push(row);
        else into.set(row.date, [row]);
      }
    }
  };
  collect(own, [saved.lines, saved.bdlLines, saved.props, saved.lineups]);
  collect(played, [saved.schedule, saved.logs, saved.zones, saved.advanced, saved.tracking]);
  const dates = new Set([...own.keys(), ...played.keys()]);
  return {
    nights: Object.fromEntries([...dates].map((date) => [date, { own: digest(own.get(date) ?? []), played: digest(played.get(date) ?? []) }])),
    current: digest([saved.injuries.entries, saved.averages, saved.standings, saved.rosters, saved.playTypes]),
    plays: nbaPlaysDigest(tapes),
  };
}

function daysAfter(date: string, days: number): string {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/** The nights to build again. Every night when nothing was built before. */
export function changedNights(before: PublishInputs | null, now: PublishInputs, nights: readonly string[], today: string): string[] {
  if (!before) return [...nights];
  const last = daysAfter(today, WINDOW_DAYS);
  const changed = (date: string, part: keyof NightInputs) => before.nights[date]?.[part] !== now.nights[date]?.[part];
  const firstPlayed = Object.keys(now.nights).filter((date) => changed(date, "played")).sort()[0];
  return nights.filter((date) => {
    if (changed(date, "own") || changed(date, "played")) return true;
    if (date > last) return false;
    if (firstPlayed !== undefined && date > firstPlayed) return true;
    return before.current !== now.current && date >= today;
  });
}

function gameTapeNight(key: string): string | null {
  const parts = key.split("/");
  return parts[0] === "game" && parts.length === 3 ? parts[1]! : null;
}

/**
 * The new names over the old ones. A night no longer in the season is dropped.
 * When tapes were not rebuilt, a current `game/` name from the last publish stays.
 */
export function mergeFiles(
  before: Readonly<Record<string, string>>,
  built: Readonly<Record<string, string>>,
  nights: readonly string[],
  tapesRebuilt = true,
): Record<string, string> {
  const season = new Set(nights);
  const keptNights = new Set(nights.flatMap((date) => NIGHT_KINDS.map((kind) => `${kind}/${date}`)));
  const prior = tapesRebuilt ? Object.fromEntries(Object.entries(before).filter(([key]) => gameTapeNight(key) === null)) : before;
  return Object.fromEntries(
    Object.entries({ ...prior, ...built }).filter(([key]) => {
      if (!key.includes("/")) return true;
      if (keptNights.has(key)) return true;
      const night = gameTapeNight(key);
      return night !== null && season.has(night);
    }),
  );
}

/** The next revision: the time, or one more than the last when the clock has not moved past it. */
export function nextRevision(before: StudioManifest | null, now: number): number {
  return Math.max(Math.floor(now / 1000), (before?.revision ?? 0) + 1);
}

/** Files no manifest named at the last full pass or at this one. A page left open for a day can still read what it opened with. */
export function expiredFiles(unusedBefore: readonly string[], unusedNow: readonly string[]): string[] {
  const before = new Set(unusedBefore);
  return unusedNow.filter((hash) => before.has(hash));
}

const FULL_EVERY_MS = 20 * 60 * 60_000;
const SNAPSHOT_EVERY_MS = 30 * 60_000;

/** Every night is built again once a day, which also picks up anything the comparison cannot see. */
export function fullPassDue(state: PublishState, now: number): boolean {
  return now - state.fullAt >= FULL_EVERY_MS;
}

/** Whether `PUBLISH_BUILD` was raised since every night was last built. */
export function rebuildDue(state: PublishState): boolean {
  return (state.build ?? 0) < PUBLISH_BUILD;
}

/** Whether a full pass is due: once a day, and soon after `PUBLISH_BUILD` is raised. */
export function dailyPassDue(state: PublishState, now: number): boolean {
  return rebuildDue(state) || fullPassDue(state, now);
}

/** The whole save is only a fallback, so it goes up now and then. */
export function snapshotDue(state: PublishState, now: number): boolean {
  return now - state.snapshotAt >= SNAPSHOT_EVERY_MS;
}
