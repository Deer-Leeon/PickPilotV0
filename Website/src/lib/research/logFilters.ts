import type { StatId } from "@/data/types";
import { computeHitRate } from "./hitRate";
import type { PropWindow } from "./propWindows";
import { average } from "./sample";
import { MIN_STAND_OUT_SAMPLE } from "./standOuts/standOut";
import { getStatValue, type BoxScoreStats } from "./stats";

/** Which season the chart draws from. This season is the default. */
export type SeasonScope = "season" | "prior" | "both";

/** How many of the newest matching games to keep. All keeps every one. */
export type GameCount = number | "all";

export interface LogFilterChoice {
  scope: SeasonScope;
  count: GameCount;
  chips: readonly string[];
}

export const DEFAULT_LOG_FILTER: LogFilterChoice = { scope: "season", count: 10, chips: [] };

/** This season's last 10 games, with no chips on. */
export function isDefaultLogFilter(choice: LogFilterChoice): boolean {
  return choice.scope === DEFAULT_LOG_FILTER.scope && choice.count === DEFAULT_LOG_FILTER.count && choice.chips.length === 0;
}

/** A played game the filters can read. A log entry satisfies it. */
export interface LogGame {
  id: string;
  date: string;
  opponentAbbr: string;
  isHome: boolean;
  restDays: number;
  min: number;
  fga: number;
  usg: number | null;
  /** Site ids of teammates who were on the sheet and did not play. */
  teammatesOut: readonly string[];
  /** Points allowed to his position group, ranked entering that game. Null until the league sample is big enough. */
  oppRanks: { dvp: number | null };
}

/** A night he missed. Home, away and the opponent are all it can answer. */
export interface MissedNight {
  id: string;
  date: string;
  opponentAbbr: string;
  isHome: boolean;
}

export interface FilterChip {
  id: string;
  label: string;
  aliases: readonly string[];
  group: "suggested" | "splits" | "stats" | "ranks";
}

const PLACE = ["home", "away"] as const;
const REST = ["b2b", "rest1", "rest2"] as const;
const MINUTES = ["min20", "min25", "min30"] as const;
const ATTEMPTS = ["fga10", "fga15"] as const;
const USAGE = ["usg20", "usg25"] as const;
const RANKS = ["dvp10", "dvp20", "dvp30"] as const;

function inRankBand(rank: number | null, id: string): boolean {
  if (rank === null) return false;
  if (id === "dvp10") return rank <= 10;
  if (id === "dvp20") return rank >= 11 && rank <= 20;
  return rank >= 21;
}

const CHIP_DEFS: readonly { id: string; label: string; aliases: readonly string[]; group: FilterChip["group"]; family: readonly string[]; test: (game: LogGame) => boolean }[] = [
  { id: "home", label: "Home", aliases: ["home", "vs"], group: "splits", family: PLACE, test: (game) => game.isHome },
  { id: "away", label: "Away", aliases: ["away", "road"], group: "splits", family: PLACE, test: (game) => !game.isHome },
  { id: "b2b", label: "Back to back", aliases: ["b2b", "back", "back-to-back"], group: "splits", family: REST, test: (game) => game.restDays === 0 },
  { id: "rest1", label: "One day rest", aliases: ["rest", "one day"], group: "splits", family: REST, test: (game) => game.restDays === 1 },
  { id: "rest2", label: "Two or more days rest", aliases: ["rest", "days"], group: "splits", family: REST, test: (game) => game.restDays >= 2 },
  { id: "min20", label: "20+ minutes", aliases: ["min", "minutes", "20"], group: "stats", family: MINUTES, test: (game) => game.min >= 20 },
  { id: "min25", label: "25+ minutes", aliases: ["min", "minutes", "25"], group: "stats", family: MINUTES, test: (game) => game.min >= 25 },
  { id: "min30", label: "30+ minutes", aliases: ["min", "minutes", "30"], group: "stats", family: MINUTES, test: (game) => game.min >= 30 },
  { id: "fga10", label: "10+ shots", aliases: ["fga", "shots", "shot attempts", "10"], group: "stats", family: ATTEMPTS, test: (game) => game.fga >= 10 },
  { id: "fga15", label: "15+ shots", aliases: ["fga", "shots", "shot attempts", "15"], group: "stats", family: ATTEMPTS, test: (game) => game.fga >= 15 },
  { id: "usg20", label: "20%+ usage", aliases: ["usg", "usage", "20"], group: "stats", family: USAGE, test: (game) => game.usg !== null && game.usg >= 20 },
  { id: "usg25", label: "25%+ usage", aliases: ["usg", "usage", "25"], group: "stats", family: USAGE, test: (game) => game.usg !== null && game.usg >= 25 },
  { id: "dvp10", label: "1-10 tough", aliases: ["rank", "ranking", "tough", "opponent"], group: "ranks", family: RANKS, test: (game) => inRankBand(game.oppRanks.dvp, "dvp10") },
  { id: "dvp20", label: "11-20", aliases: ["rank", "ranking", "opponent"], group: "ranks", family: RANKS, test: (game) => inRankBand(game.oppRanks.dvp, "dvp20") },
  { id: "dvp30", label: "21-30 soft", aliases: ["rank", "ranking", "soft", "opponent"], group: "ranks", family: RANKS, test: (game) => inRankBand(game.oppRanks.dvp, "dvp30") },
];

const BY_ID = new Map(CHIP_DEFS.map((def) => [def.id, def]));

function opponentOf(id: string): string | null {
  const match = /^opp:([A-Za-z]{2,3})$/.exec(id);
  return match ? match[1]!.toUpperCase() : null;
}

function outOf(id: string): string | null {
  const match = /^out:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(id);
  return match ? match[1]! : null;
}

function familyOf(id: string): readonly string[] {
  return BY_ID.get(id)?.family ?? [id];
}

/** Turns a chip on, or off when it was already on. One choice from each family stays. */
export function toggleChip(choice: LogFilterChoice, id: string): LogFilterChoice {
  const family = new Set(familyOf(id));
  const on = choice.chips.includes(id);
  const kept = choice.chips.filter((chip) => chip !== id && !family.has(chip));
  return { ...choice, chips: on ? kept : [...kept, id] };
}

function passes(game: LogGame, chips: readonly string[]): boolean {
  const places = chips.filter((chip) => chip === "home" || chip === "away");
  const rests = chips.filter((chip) => (REST as readonly string[]).includes(chip));
  const minutes = chips.filter((chip) => (MINUTES as readonly string[]).includes(chip));
  const attempts = chips.filter((chip) => (ATTEMPTS as readonly string[]).includes(chip));
  const usage = chips.filter((chip) => (USAGE as readonly string[]).includes(chip));
  const opponents = chips.flatMap((chip) => {
    const abbr = opponentOf(chip);
    return abbr ? [abbr] : [];
  });
  const outs = chips.flatMap((chip) => {
    const id = outOf(chip);
    return id ? [id] : [];
  });
  const ranks = chips.filter((chip) => (RANKS as readonly string[]).includes(chip));
  if (places.length > 0 && !places.some((chip) => BY_ID.get(chip)?.test(game))) return false;
  if (rests.length > 0 && !rests.some((chip) => BY_ID.get(chip)?.test(game))) return false;
  if (minutes.length > 0 && !minutes.some((chip) => BY_ID.get(chip)?.test(game))) return false;
  if (attempts.length > 0 && !attempts.some((chip) => BY_ID.get(chip)?.test(game))) return false;
  if (usage.length > 0 && !usage.some((chip) => BY_ID.get(chip)?.test(game))) return false;
  if (opponents.length > 0 && !opponents.includes(game.opponentAbbr)) return false;
  if (outs.length > 0 && !outs.every((id) => game.teammatesOut.includes(id))) return false;
  if (ranks.length > 0 && !ranks.some((chip) => BY_ID.get(chip)?.test(game))) return false;
  return true;
}

function missesAnswer(chips: readonly string[]): boolean {
  return chips.every((chip) => chip === "home" || chip === "away" || opponentOf(chip) !== null);
}

function scopeGames<T>(current: readonly T[], prior: readonly T[], scope: SeasonScope): T[] {
  if (scope === "prior") return [...prior];
  if (scope === "both") return [...prior, ...current];
  return [...current];
}

export interface FilteredLog<T, M> {
  games: T[];
  missed: M[];
  /** What the empty chart says. Null when there are games to draw. */
  empty: string | null;
}

/**
 * The games the chart draws for one choice.
 *
 * The season pool is filtered first, then the newest count is kept. A miss
 * stays only when every chip can be answered from that night and it matches.
 * A minutes, shots or usage chip drops misses. The 2025 pool has none.
 */
export function applyLogFilters<T extends LogGame, M extends MissedNight>(
  current: readonly T[],
  prior: readonly T[],
  missed: readonly M[],
  choice: LogFilterChoice,
): FilteredLog<T, M> {
  const pool = scopeGames(current, prior, choice.scope);
  const matched = pool.filter((game) => passes(game, choice.chips));
  const games = choice.count === "all" ? matched : matched.slice(-choice.count);
  const empty = games.length > 0 ? null : pool.length === 0 && choice.scope === "season" && choice.chips.length === 0 ? "No completed games yet." : "No matching games.";
  if (games.length === 0 || choice.scope === "prior" || !missesAnswer(choice.chips)) return { games, missed: [], empty };
  const fitting = missed.filter((game) => passes({ ...game, restDays: 0, min: 0, fga: 0, usg: null, teammatesOut: [], oppRanks: { dvp: null } }, choice.chips));
  if (choice.count === "all") return { games, missed: fitting, empty };
  const first = games[0]?.date ?? "";
  const last = games[games.length - 1]?.date ?? "";
  return { games, missed: fitting.filter((game) => game.date >= first && game.date <= last), empty };
}

/** The chips this pool can fill. A split no game matches is left out. */
export function availableChips(games: readonly LogGame[]): FilterChip[] {
  const chips: FilterChip[] = [];
  for (const def of CHIP_DEFS) {
    const shown = def.id.startsWith("fga") ? games.some((game) => game.fga > 0 && def.test(game)) : def.id.startsWith("usg") ? games.some((game) => game.usg !== null && def.test(game)) : games.some(def.test);
    if (shown) chips.push({ id: def.id, label: def.label, aliases: def.aliases, group: def.group });
  }
  const counts = new Map<string, number>();
  for (const game of games) counts.set(game.opponentAbbr, (counts.get(game.opponentAbbr) ?? 0) + 1);
  const opponents = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  for (const [abbr] of opponents) {
    chips.push({ id: `opp:${abbr}`, label: abbr, aliases: [abbr.toLowerCase()], group: "splits" });
  }
  return chips;
}

const SUGGESTED = new Set(["home", "away", "b2b", "min30"]);

/** Home, away, a back to back, 30 minutes, and tonight's opponent when he has played them. */
export function suggestedChips(chips: readonly FilterChip[], tonight: string | null): FilterChip[] {
  const want = new Set(SUGGESTED);
  if (tonight) want.add(`opp:${tonight}`);
  return chips.filter((chip) => want.has(chip.id));
}

/** The chips whose name or short name contains the query. An empty query keeps the list. */
export function matchChips(chips: readonly FilterChip[], query: string): FilterChip[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...chips];
  return chips.filter((chip) => [chip.label, ...chip.aliases].some((word) => word.toLowerCase().includes(needle)));
}

export function chipLabel(id: string, chips: readonly FilterChip[]): string {
  return chips.find((chip) => chip.id === id)?.label ?? opponentOf(id) ?? id;
}

export interface CellFlags {
  "data-log-cell": "";
  "data-home": "0" | "1";
  "data-opp": string;
  "data-rest": "0" | "1" | "2";
  "data-min20": "0" | "1";
  "data-min25": "0" | "1";
  "data-min30": "0" | "1";
  "data-fga10": "0" | "1";
  "data-fga15": "0" | "1";
  "data-usg20": "0" | "1";
  "data-usg25": "0" | "1";
  "data-dvp10": "0" | "1";
  "data-dvp20": "0" | "1";
  "data-dvp30": "0" | "1";
  "data-miss": "0" | "1";
  "data-out": string;
}

function bit(on: boolean): "0" | "1" {
  return on ? "1" : "0";
}

/** The marks a chart column needs so a checked filter can hide the games it excludes. */
export function cellFlags(game: Pick<LogGame, "isHome" | "opponentAbbr" | "restDays" | "min" | "fga" | "usg" | "teammatesOut" | "oppRanks">, missed = false): CellFlags {
  const rank = game.oppRanks.dvp;
  return {
    "data-log-cell": "",
    "data-home": bit(game.isHome),
    "data-opp": game.opponentAbbr,
    "data-rest": game.restDays <= 0 ? "0" : game.restDays === 1 ? "1" : "2",
    "data-min20": bit(!missed && game.min >= 20),
    "data-min25": bit(!missed && game.min >= 25),
    "data-min30": bit(!missed && game.min >= 30),
    "data-fga10": bit(!missed && game.fga >= 10),
    "data-fga15": bit(!missed && game.fga >= 15),
    "data-usg20": bit(!missed && game.usg !== null && game.usg >= 20),
    "data-usg25": bit(!missed && game.usg !== null && game.usg >= 25),
    "data-dvp10": bit(!missed && rank !== null && rank <= 10),
    "data-dvp20": bit(!missed && rank !== null && rank >= 11 && rank <= 20),
    "data-dvp30": bit(!missed && rank !== null && rank >= 21),
    "data-miss": bit(missed),
    "data-out": missed ? "" : game.teammatesOut.join(" "),
  };
}

function scopeOf(tokens: readonly string[]): SeasonScope {
  if (tokens.includes("both")) return "both";
  if (tokens.includes("prior")) return "prior";
  return "season";
}

function countOf(tokens: readonly string[]): GameCount {
  const token = tokens.find((item) => item.startsWith("n:"));
  if (!token) return 10;
  if (token === "n:all") return "all";
  const count = Number(token.slice(2));
  return Number.isInteger(count) && count >= 1 && count <= 99 ? count : 10;
}

function chipsOf(tokens: readonly string[]): string[] {
  const chips: string[] = [];
  for (const token of tokens) {
    if (BY_ID.has(token) && !chips.includes(token)) chips.push(token);
    const abbr = opponentOf(token);
    if (abbr && !chips.includes(`opp:${abbr}`)) chips.push(`opp:${abbr}`);
    const teammate = outOf(token);
    if (teammate && !chips.includes(`out:${teammate}`)) chips.push(`out:${teammate}`);
  }
  return chips;
}

/** Reads a shareable filter string. An empty or unknown value is the default. */
export function parseLogFilters(value: string | null | undefined): LogFilterChoice {
  if (!value) return { ...DEFAULT_LOG_FILTER, chips: [] };
  const tokens = value.split(",").map((token) => token.trim()).filter(Boolean);
  return { scope: scopeOf(tokens), count: countOf(tokens), chips: chipsOf(tokens) };
}

function chipOrder(id: string): string {
  const abbr = opponentOf(id);
  return abbr ? `opp:${abbr}` : id;
}

/** A shareable string, or null when the choice is this season's last 10 with no chips. */
export function serializeLogFilters(choice: LogFilterChoice): string | null {
  const parts: string[] = [];
  if (choice.scope === "prior") parts.push("prior");
  if (choice.scope === "both") parts.push("both");
  if (choice.count === "all") parts.push("n:all");
  else if (choice.count !== 10) parts.push(`n:${choice.count}`);
  const chips = [...choice.chips].map(chipOrder).sort();
  parts.push(...chips);
  return parts.length > 0 ? parts.join(",") : null;
}

/** The sample one of the chart's five windows is, before any extra chips. */
export function choiceForWindow(window: PropWindow, tonight: string): LogFilterChoice {
  switch (window) {
    case "l5":
      return { scope: "season", count: 5, chips: [] };
    case "l10":
      return { scope: "season", count: 10, chips: [] };
    case "season":
      return { scope: "season", count: "all", chips: [] };
    case "prior":
      return { scope: "prior", count: "all", chips: [] };
    case "h2h":
      return { scope: "both", count: "all", chips: tonight ? [`opp:${tonight}`] : [] };
  }
}

/** The window chip that matches this sample. Extra chips still leave the sample lit. Null is a custom count. */
export function litWindow(choice: LogFilterChoice, tonight: string): PropWindow | null {
  const opponent = tonight ? `opp:${tonight}` : null;
  if (choice.scope === "both" && choice.count === "all" && opponent && choice.chips.includes(opponent)) return "h2h";
  if (choice.scope === "season" && choice.count === 5) return "l5";
  if (choice.scope === "season" && choice.count === 10) return "l10";
  if (choice.scope === "season" && choice.count === "all") return "season";
  if (choice.scope === "prior" && choice.count === "all") return "prior";
  return null;
}

/** True when the choice is exactly that window, so the URL can keep the window and drop the filter string. */
export function exactWindow(choice: LogFilterChoice, tonight: string): PropWindow | null {
  const lit = litWindow(choice, tonight);
  if (!lit) return null;
  return serializeLogFilters(choice) === serializeLogFilters(choiceForWindow(lit, tonight)) ? lit : null;
}

/** What the chart uses. A filter string wins. Otherwise the window chip does. */
export function effectiveChoice(window: PropWindow, filters: string | null | undefined, tonight: string): LogFilterChoice {
  return filters ? parseLogFilters(filters) : choiceForWindow(window, tonight);
}

/**
 * The sample a window chip opens. Filters the player turned on come along.
 * Head to head's opponent stays with head to head, so last 10 and the season
 * are not narrowed to tonight's opponent.
 */
export function previewChoice(window: PropWindow, choice: LogFilterChoice, tonight: string): LogFilterChoice {
  const base = choiceForWindow(window, tonight);
  const lit = litWindow(choice, tonight);
  const owned = new Set(lit ? choiceForWindow(lit, tonight).chips : []);
  const tonightChip = tonight ? `opp:${tonight}` : null;
  const extras = choice.chips.filter((chip) => {
    if (owned.has(chip)) return false;
    if (window === "h2h") return opponentOf(chip) === null;
    return chip !== tonightChip;
  });
  const chips = [...new Set([...extras, ...base.chips])];
  return { scope: base.scope, count: base.count, chips };
}

/** Both sides need this many games before the swing is a real difference. */
const MIN_SWING_GAMES = 2;

/**
 * His average without the teammate, minus his average with him.
 * Null until both sides have two games.
 */
export function teammateSwing<T extends LogGame & BoxScoreStats>(games: readonly T[], stat: StatId, teammateId: string): number | null {
  const without: number[] = [];
  const together: number[] = [];
  for (const game of games) {
    const value = getStatValue(game, stat);
    if (game.teammatesOut.includes(teammateId)) without.push(value);
    else together.push(value);
  }
  if (without.length < MIN_SWING_GAMES || together.length < MIN_SWING_GAMES) return null;
  const apart = average(without);
  const withHim = average(together);
  if (apart === null || withHim === null) return null;
  return apart - withHim;
}

/** The rate to print. Null below five decided games, and null when nothing was decided. */
export function filteredRate<T extends BoxScoreStats>(games: readonly T[], stat: StatId, line: number): number | null {
  const hit = computeHitRate(games.map((game) => getStatValue(game, stat)), line);
  return hit.total >= MIN_STAND_OUT_SAMPLE && hit.rate !== null ? hit.rate : null;
}
