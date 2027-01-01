import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON } from "@/lib/season";
import type { RankWindow } from "../oppFilterRanks";
import type { PropWindow } from "../propWindows";
import { ALL_CHART_SEASONS, DEFAULT_LOG_FILTER, LAST_SEASON, THIS_SEASON, chipKey, parseRangeToken, rankWindowOf, sameSeasons, seasonsOf, tidyRange, type GameCount, type LogFilterChoice, type SeasonScope } from "./choice";
import { SPLIT_BY_ID, opponentOf } from "./definitions";
import { teammateOf } from "./teammates";

const OLD_TOKENS: Record<string, string> = {
  min20: "min:20~",
  min25: "min:25~",
  min30: "min:30~",
  fga10: "fga:10~",
  fga15: "fga:15~",
  usg20: "usg:20~",
  usg25: "usg:25~",
  dvp10: "dvp:1~10",
  dvp20: "dvp:11~20",
  dvp30: "dvp:21~30",
};

function seasonsFrom(value: string, tokens: readonly string[]): SeasonScope {
  if (tokens.includes("both")) return [PRIOR_SEASON, DEFAULT_SEASON];
  if (tokens.includes("prior")) return LAST_SEASON;
  const match = /(?:^|,)s:((?:2024|2025|2026)(?:,(?:2024|2025|2026))*)/.exec(value);
  if (match) return seasonsOf(match[1]!.split(",").map(Number));
  return THIS_SEASON;
}

function tokensOf(value: string): string[] {
  return value.split(",").map((token) => token.trim()).filter(Boolean);
}

function rankWindowFrom(tokens: readonly string[]): RankWindow {
  const token = tokens.find((item) => item.startsWith("rw:"));
  if (token === "rw:l5" || token === "rw:l10" || token === "rw:l15") return token.slice(3) as RankWindow;
  return "all";
}

function countOf(tokens: readonly string[]): GameCount {
  const token = tokens.find((item) => item.startsWith("n:"));
  if (!token) return 10;
  if (token === "n:all") return 20;
  const count = Number(token.slice(2));
  return Number.isInteger(count) && count >= 1 && count <= 99 ? count : 10;
}

function hasCountToken(tokens: readonly string[]): boolean {
  return tokens.some((token) => token.startsWith("n:"));
}

function namesSeasons(value: string, tokens: readonly string[]): boolean {
  return tokens.includes("both") || tokens.includes("prior") || /(?:^|,)s:/.test(value);
}

function fullSeasonWindow(window: PropWindow): boolean {
  return window === "season" || window === "prior" || window === "h2h";
}

function mappedToken(token: string): string | null {
  if (OLD_TOKENS[token]) return OLD_TOKENS[token]!;
  if (SPLIT_BY_ID.has(token) || token === "rest1" || token === "rest2") return token;
  const range = parseRangeToken(token);
  return range ? tidyRange(range) : null;
}

function chipsOf(tokens: readonly string[]): string[] {
  const chips: string[] = [];
  for (const token of tokens) {
    const mapped = mappedToken(token);
    if (mapped && !chips.some((chip) => chipKey(chip) === chipKey(mapped))) chips.push(mapped);
    const abbr = opponentOf(token);
    if (abbr && !chips.includes(`opp:${abbr}`)) chips.push(`opp:${abbr}`);
    const mate = teammateOf(token);
    if (mate) {
      const next = chips.filter((chip) => teammateOf(chip)?.id !== mate.id);
      next.push(token);
      chips.length = 0;
      chips.push(...next);
    }
  }
  return chips;
}

/** Reads a shareable filter string. An empty or unknown value is the default. */
export function parseLogFilters(value: string | null | undefined): LogFilterChoice {
  if (!value) return { ...DEFAULT_LOG_FILTER, chips: [] };
  const tokens = tokensOf(value);
  return { scope: seasonsFrom(value, tokens), count: countOf(tokens), chips: chipsOf(tokens), rankWindow: rankWindowFrom(tokens) };
}

function chipOrder(id: string): string {
  const abbr = opponentOf(id);
  return abbr ? `opp:${abbr}` : id;
}

/** A shareable string, or null when the choice is this season's last 10 with no chips. A full season writes no count. */
export function serializeLogFilters(choice: LogFilterChoice): string | null {
  const parts: string[] = [];
  if (!sameSeasons(choice.scope, THIS_SEASON)) parts.push(`s:${choice.scope.join(",")}`);
  if (choice.count !== "all" && choice.count !== 10) parts.push(`n:${choice.count}`);
  if (rankWindowOf(choice) !== "all") parts.push(`rw:${rankWindowOf(choice)}`);
  const chips = [...choice.chips].map(chipOrder).sort();
  parts.push(...chips);
  return parts.length > 0 ? parts.join(",") : null;
}

/** The sample one of the chart's five windows is, before any extra chips. */
export function choiceForWindow(window: PropWindow, tonight: string): LogFilterChoice {
  switch (window) {
    case "l5":
      return { scope: THIS_SEASON, count: 5, chips: [], rankWindow: "all" };
    case "l10":
      return { scope: THIS_SEASON, count: 10, chips: [], rankWindow: "all" };
    case "season":
      return { scope: THIS_SEASON, count: "all", chips: [], rankWindow: "all" };
    case "prior":
      return { scope: LAST_SEASON, count: "all", chips: [], rankWindow: "all" };
    case "h2h":
      return { scope: ALL_CHART_SEASONS, count: "all", chips: tonight ? [`opp:${tonight}`] : [], rankWindow: "all" };
  }
}

/** The window chip that matches this sample. Extra chips still leave the sample lit. Null is a custom count. */
export function litWindow(choice: LogFilterChoice, tonight: string): PropWindow | null {
  const opponent = tonight ? `opp:${tonight}` : null;
  if (sameSeasons(choice.scope, ALL_CHART_SEASONS) && choice.count === "all" && opponent && choice.chips.includes(opponent)) return "h2h";
  if (choice.count === 5) return "l5";
  if (choice.count === 10) return "l10";
  if (sameSeasons(choice.scope, LAST_SEASON) && choice.count === "all") return "prior";
  if (choice.count === "all") return "season";
  return null;
}

/** True when the choice is exactly that window, so the URL can keep the window and drop the filter string. */
export function exactWindow(choice: LogFilterChoice, tonight: string): PropWindow | null {
  const lit = litWindow(choice, tonight);
  if (!lit) return null;
  return serializeLogFilters(choice) === serializeLogFilters(choiceForWindow(lit, tonight)) ? lit : null;
}

/** The window a chart opens on: 25/26 when he has no games this season and some then. */
export function openingWindow(current: readonly unknown[], prior: readonly unknown[], older: readonly unknown[] = []): PropWindow {
  void older;
  return current.length === 0 && prior.length > 0 ? "prior" : "l10";
}

/**
 * The sample a chart opens on. Last 10 of 25/26 when he has no games this
 * season and some then; last 10 of 24/25 when that is the only log he has.
 */
export function openingChoice(current: readonly unknown[], prior: readonly unknown[], older: readonly unknown[], tonight: string): LogFilterChoice {
  if (current.length === 0 && prior.length > 0) return choiceForWindow("prior", tonight);
  if (current.length === 0 && older.length > 0) return { scope: [OLDER_SEASON], count: 10, chips: [], rankWindow: "all" };
  return choiceForWindow("l10", tonight);
}

/** The window the address names, or the one this player's chart opens on. */
export function chartWindow(asked: PropWindow | null | undefined, current: readonly unknown[], prior: readonly unknown[], older: readonly unknown[] = []): PropWindow {
  return asked ?? openingWindow(current, prior, older);
}

/** What the address keeps for a chosen window. The one the chart opens on stays out. */
export function windowParam(chosen: PropWindow | null, opening: PropWindow): PropWindow | null {
  return chosen === opening ? null : chosen;
}

/**
 * What the chart uses. A filter string with `n:` wins, and an old `n:all` is 20.
 * Filters with no count keep Season, 25/26 or H2H as a full season, plus those
 * seasons and chips. Anything else is the last 10, or the window when Filters is empty.
 */
export function effectiveChoice(window: PropWindow, filters: string | null | undefined, tonight: string): LogFilterChoice {
  if (!filters) return choiceForWindow(window, tonight);
  const parsed = parseLogFilters(filters);
  const tokens = tokensOf(filters);
  if (hasCountToken(tokens) || !fullSeasonWindow(window)) return parsed;
  const base = choiceForWindow(window, tonight);
  return {
    scope: namesSeasons(filters, tokens) ? parsed.scope : base.scope,
    count: base.count,
    chips: [...new Set([...parsed.chips, ...base.chips])],
    rankWindow: parsed.rankWindow,
  };
}

/**
 * The address for a chart choice. Season, 25/26 and H2H keep `window=` and put
 * only seasons and chips in `filters`, so a chip does not collapse a full season.
 */
export function chartAddress(choice: LogFilterChoice, tonight: string, opening: PropWindow): { window: PropWindow | null; filters: string | null } {
  const lit = litWindow(choice, tonight);
  const preset = exactWindow(choice, tonight);
  if (!preset && lit && fullSeasonWindow(lit)) {
    return { window: windowParam(lit, opening), filters: serializeLogFilters(choice) };
  }
  return { window: windowParam(preset, opening), filters: preset ? null : serializeLogFilters(choice) };
}

/**
 * The sample a window chip opens. Filters the player turned on come along.
 * Head to head's opponent stays with head to head, so last 10 and the season
 * are not narrowed to tonight's opponent. L5, L10 and Season keep the seasons
 * already on.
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
  const scope = window === "l5" || window === "l10" || window === "season" ? choice.scope : base.scope;
  return { scope, count: base.count, chips, rankWindow: rankWindowOf(choice) };
}
