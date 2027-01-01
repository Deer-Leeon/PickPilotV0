import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import type { LeaguePerformers } from "@/lib/research/broadcast/playerBoard";
import type { PlayerNightFile } from "@/lib/research/broadcast/playerFile";
import type { TeamBoxLine } from "@/lib/research/team/teamLog";
import type { SearchPlayer } from "@/lib/search/catalog";
import type { SearchAppearances } from "@/lib/search/searchTarget";
import type { SearchTrendNight } from "@/lib/search/trending";
import type { PackedGames, ShellSeason } from "@/lib/shellSeason";
import type { ClubRecord } from "@/lib/slateTeams";
import { readChecks, type DataChecks } from "../dataChecks";
import type { SavedPlay } from "../fixtures/nba/realPlays";
import type { ClubBenchDepth, ClubShare, InjuryReportEntry, LeaderRow, RealMatchupSource, TeamProfile } from "../types";

/**
 * Raise this when a file's shape changes. A manifest in another format is
 * ignored, so a deploy never reads files an older publisher wrote.
 */
export const STUDIO_FILES_FORMAT = 6;

/** The frame every page draws: nights, clubs, records, and the nights that have a roster or a prop. */
export interface ShellFile {
  season: ShellSeason;
  records: ClubRecord[];
  playerNights: string[];
}

export interface SearchFile {
  players: SearchPlayer[];
  trends: SearchTrendNight[];
  /** Optional, so files from an older publisher still open. */
  appearances?: SearchAppearances;
}

export interface ClubsFile {
  profiles: [string, TeamProfile][];
  conferences: Record<string, "East" | "West">;
}

/** What the team page reads and no other page does. */
export interface HistoryFile {
  prior: PackedGames;
  boxes: TeamBoxLine[];
  priorBoxes: TeamBoxLine[];
}

export interface MatchupFile {
  sources: RealMatchupSource[];
  depth: { away: ClubBenchDepth; home: ClubBenchDepth }[];
  share: { away: ClubShare; home: ClubShare }[];
}

/** One file per league-wide list. */
export interface SharedFiles {
  shell: ShellFile;
  search: SearchFile;
  performers: LeaguePerformers;
  season: PackedGames;
  /** Each club's current injury list, by team id. */
  injuries: Record<string, InjuryReportEntry[]>;
  clubs: ClubsFile;
  history: HistoryFile;
}

/** One file per night. */
export interface NightFiles {
  night: PlayerNightFile;
  leaders: LeaderRow[];
  matchup: MatchupFile;
}

/** One live or final game's saved plays. A scheduled game has no tape. */
export interface NbaGameTape {
  gameId: string;
  date: string;
  away: string;
  home: string;
  plays: SavedPlay[];
}

export type SharedKey = keyof SharedFiles;
export type NightKind = keyof NightFiles;
export type NightKey<K extends NightKind = NightKind> = `${K}/${string}`;
export type GameTapeKey = `game/${string}/${string}`;
export type StudioFileKey = SharedKey | NightKey | GameTapeKey;

export const SHARED_KEYS = ["shell", "search", "performers", "season", "injuries", "clubs", "history"] as const satisfies readonly SharedKey[];
export const NIGHT_KINDS = ["night", "leaders", "matchup"] as const satisfies readonly NightKind[];

/** Every file's current name. A player's research is named inside his night's file. */
export interface StudioManifest {
  format: number;
  /** Seconds since 1970 when the data was saved. A later save is always a larger number. */
  revision: number;
  files: Record<string, string>;
}

export interface EncodedFile {
  hash: string;
  body: Buffer;
}

/** The bytes to store, named by what is in them. The same data always gets the same name. */
export function encodeStudioFile(value: unknown): EncodedFile {
  const json = JSON.stringify(value);
  const hash = createHash("sha256").update(`${STUDIO_FILES_FORMAT}\n`).update(json).digest("hex").slice(0, 24);
  return { hash, body: gzipSync(json, { level: 6 }) };
}

export function decodeStudioFile<T>(bytes: Uint8Array): T {
  return JSON.parse(gunzipSync(bytes).toString("utf8")) as T;
}

/** The manifest in these bytes, or null when they are not one this build can read. */
export function parseStudioManifest(text: string): StudioManifest | null {
  try {
    const parsed = JSON.parse(text) as Partial<StudioManifest> | null;
    if (!parsed || parsed.format !== STUDIO_FILES_FORMAT) return null;
    if (typeof parsed.revision !== "number" || !Number.isFinite(parsed.revision)) return null;
    if (typeof parsed.files !== "object" || parsed.files === null) return null;
    return { format: parsed.format, revision: parsed.revision, files: parsed.files };
  } catch {
    return null;
  }
}

/** The small file a page asks for first: which save is current, and when its prices were last confirmed. */
export interface StudioRevision {
  format: number;
  revision: number;
  /** Null when the publisher had no times. */
  checked: DataChecks | null;
}

/** Null when these bytes are not a revision this build can read. The manifest answers instead. */
export function parseStudioRevision(text: string): StudioRevision | null {
  try {
    const parsed = JSON.parse(text) as Partial<StudioRevision> | null;
    if (!parsed || parsed.format !== STUDIO_FILES_FORMAT || typeof parsed.revision !== "number" || !Number.isFinite(parsed.revision)) return null;
    return { format: parsed.format, revision: parsed.revision, checked: readChecks(parsed.checked) };
  } catch {
    return null;
  }
}

/** The manifest with the later data. A deploy can carry newer files than Storage when Storage has been down. */
export function newerManifest(left: StudioManifest | null, right: StudioManifest | null): StudioManifest | null {
  if (!left) return right;
  if (!right) return left;
  return right.revision > left.revision ? right : left;
}
