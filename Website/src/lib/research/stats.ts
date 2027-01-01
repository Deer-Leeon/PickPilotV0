// Only types are imported, because the pull scripts load this file without the website's loader.
import type { BookId, PlayerProp, StatId } from "../../data/types";

/** The counting stats every box score row carries. */
export interface CoreStats {
  pts: number;
  reb: number;
  ast: number;
  threes: number;
}

/** Counts a row may lack. Absent or null is unknown, or a period he sat out, and is never read as zero. */
export interface ExtraStats {
  stl?: number | null;
  blk?: number | null;
  tov?: number | null;
  fta?: number | null;
  pf?: number | null;
  /** First quarter. */
  q1p?: number | null;
  q1r?: number | null;
  q1a?: number | null;
  /** First half points. */
  h1p?: number | null;
}

/** The counting stats a box score row carries to derive the stat families. */
export type BoxScoreStats = CoreStats & ExtraStats;
export type StatPart = keyof BoxScoreStats;
export type ExtraPart = keyof ExtraStats;

/** Packed logs follow this order, so a new part goes at the end. */
export const EXTRA_PARTS: readonly ExtraPart[] = ["stl", "blk", "tov", "fta", "pf", "q1p", "q1r", "q1a", "h1p"];

export type StatGroupId = "main" | "combos" | "defense" | "fantasy" | "periods";

export const STAT_GROUPS: readonly { id: StatGroupId; label: string; short: string }[] = [
  { id: "main", label: "Main", short: "Main" },
  { id: "combos", label: "Combos", short: "Combos" },
  { id: "defense", label: "Defense", short: "Defense" },
  { id: "fantasy", label: "Fantasy", short: "Fantasy" },
  { id: "periods", label: "Periods", short: "Periods" },
];

export interface StatFamily {
  id: StatId;
  /** Tab and menu label: "Points", "Pts+Reb". */
  label: string;
  /** Compact label used in lines and chips: "PTS", "R+A". */
  shortLabel: string;
  group: StatGroupId;
  /** One count, a sum of counts, a weighted score, or a yes or no each night. */
  kind: "count" | "sum" | "weighted" | "yesno";
  period: "game" | "q1" | "h1";
  /** Box score fields the value is read from. */
  components: StatPart[];
  /** Tenths of a point for each component, on a weighted score. */
  weights?: Partial<Record<StatPart, number>>;
  /** How many components must reach ten, on a yes or no. */
  tens?: number;
  /** Offered as a single Yes price, with no under. */
  oneSided?: true;
  /** More of it is worse for the player. */
  lowerIsBetter?: true;
  /** The only operator whose line counts. */
  book?: BookId;
  /** In words, as it reads in a sentence. A sum of counts writes its own. */
  noun?: string;
  /** What the search reads as this stat. */
  words: readonly string[];
}

/** The eight stats every league and every older file carries. */
export const CORE_STATS = ["PTS", "AST", "REB", "3PM", "PA", "PR", "RA", "PRA"] as const satisfies readonly StatId[];
export type CoreStat = (typeof CORE_STATS)[number];

/** Menu order, group by group. */
export const STAT_IDS = [
  "PTS", "REB", "AST", "3PM", "FTA", "TOV",
  "PR", "PA", "RA", "PRA", "DD", "TD",
  "STL", "BLK", "SB", "PF",
  "FSPP", "FSUD",
  "Q1PTS", "Q1REB", "Q1AST", "H1PTS",
] as const satisfies readonly StatId[];

/** The stats a tab row shows before its More menu. */
export const TAB_STATS: readonly StatId[] = ["PTS", "REB", "AST", "3PM"];

const FIVES: StatPart[] = ["pts", "reb", "ast", "stl", "blk"];
const FANTASY: Partial<Record<StatPart, number>> = { pts: 10, reb: 12, ast: 15, stl: 30, blk: 30, tov: -10 };

type Extra = Partial<Omit<StatFamily, "id" | "label" | "shortLabel" | "group" | "components" | "words">>;

function family(id: StatId, label: string, shortLabel: string, group: StatGroupId, components: StatPart[], words: readonly string[], extra: Extra = {}): StatFamily {
  return { id, label, shortLabel, group, kind: components.length > 1 ? "sum" : "count", period: "game", components, words, ...extra };
}

const quarter = (what: readonly string[]) => ["1q", "q1", "1st quarter", "first quarter", "1st qtr"].flatMap((when) => what.flatMap((word) => [`${when} ${word}`, `${word} ${when}`]));

const FAMILIES: StatFamily[] = [
  family("PTS", "Points", "PTS", "main", ["pts"], ["pts", "pt", "point", "points", "scoring"]),
  family("REB", "Rebounds", "REB", "main", ["reb"], ["reb", "rebs", "rbs", "rb", "rebound", "rebounds", "rebounding", "board", "boards", "glass", "trb"]),
  family("AST", "Assists", "AST", "main", ["ast"], ["ast", "asts", "assist", "assists", "assisting", "dime", "dimes", "apg"]),
  family("3PM", "Threes", "3PM", "main", ["threes"], ["3", "3s", "3pm", "3pt", "3pts", "3p", "3ptm", "fg3m", "three", "threes", "treys", "3 pointers", "3pointers", "threepointers", "three pointers", "3 point", "three point", "triples"]),
  family("FTA", "FT attempted", "FTA", "main", ["fta"], ["fta", "ftas", "ft attempts", "ft attempted", "free throw attempts", "free throws attempted", "free throw attempted", "free throws"]),
  family("TOV", "Turnovers", "TOV", "main", ["tov"], ["tov", "tovs", "turnover", "turnovers"], { lowerIsBetter: true }),
  family("PR", "Pts+Reb", "P+R", "combos", ["pts", "reb"], ["pr", "p r", "pts reb", "points rebounds", "pts rebs"]),
  family("PA", "Pts+Ast", "P+A", "combos", ["pts", "ast"], ["pa", "p a", "pts ast", "points assists"]),
  family("RA", "Reb+Ast", "R+A", "combos", ["reb", "ast"], ["ra", "r a", "reb ast", "rebs asts", "rebounds assists"]),
  family("PRA", "Pts+Reb+Ast", "PRA", "combos", ["pts", "reb", "ast"], ["pra", "p r a", "pts reb ast", "points rebounds assists", "pts rebs asts"]),
  family("DD", "Double-double", "DD", "combos", FIVES, ["dd", "dbl dbl", "double double", "double doubles", "doubledouble"], { kind: "yesno", tens: 2, oneSided: true, noun: "double-doubles" }),
  family("TD", "Triple-double", "TD", "combos", FIVES, ["td", "triple double", "triple doubles", "tripledouble"], { kind: "yesno", tens: 3, oneSided: true, noun: "triple-doubles" }),
  family("STL", "Steals", "STL", "defense", ["stl"], ["stl", "stls", "steal", "steals"]),
  family("BLK", "Blocks", "BLK", "defense", ["blk"], ["blk", "blks", "block", "blocks"]),
  family("SB", "Stl+Blk", "S+B", "defense", ["stl", "blk"], ["stocks", "stlks", "stl blk", "blk stl", "steals blocks", "blocks steals", "blks stls", "stls blks"]),
  family("PF", "Fouls", "PF", "defense", ["pf"], ["foul", "fouls", "personal fouls"], { lowerIsBetter: true }),
  family("FSPP", "PrizePicks fantasy", "PP FS", "fantasy", Object.keys(FANTASY) as StatPart[], ["fantasy", "fantasy score", "fantasy points", "fpts", "prizepicks", "prize picks", "prizepicks fantasy", "fantasy prizepicks", "prizepicks fantasy score"], { kind: "weighted", weights: FANTASY, book: "PP", noun: "PrizePicks fantasy points" }),
  family("FSUD", "Underdog fantasy", "UD FS", "fantasy", Object.keys(FANTASY) as StatPart[], ["underdog", "underdog fantasy", "fantasy underdog", "underdog fantasy score", "underdog fantasy points"], { kind: "weighted", weights: FANTASY, book: "UD", noun: "Underdog fantasy points" }),
  family("Q1PTS", "1Q points", "1Q PTS", "periods", ["q1p"], quarter(["pts", "points"]), { period: "q1" }),
  family("Q1REB", "1Q rebounds", "1Q REB", "periods", ["q1r"], quarter(["reb", "rebs", "rebounds"]), { period: "q1" }),
  family("Q1AST", "1Q assists", "1Q AST", "periods", ["q1a"], quarter(["ast", "asts", "assists"]), { period: "q1" }),
  family("H1PTS", "1H points", "1H PTS", "periods", ["h1p"], ["1h", "h1", "1st half", "first half"].flatMap((when) => ["pts", "points"].flatMap((word) => [`${when} ${word}`, `${word} ${when}`])), { period: "h1" }),
];

export const STAT_FAMILIES = Object.fromEntries(FAMILIES.map((entry) => [entry.id, entry])) as Record<StatId, StatFamily>;

const PARTS: Record<StatPart, string> = {
  pts: "points", reb: "rebounds", ast: "assists", threes: "made threes", stl: "steals", blk: "blocks", tov: "turnovers",
  fta: "free throw attempts", pf: "personal fouls", q1p: "first quarter points", q1r: "first quarter rebounds", q1a: "first quarter assists", h1p: "first half points",
};

/** A box score field's short heading. */
export const PART_LABELS: Record<StatPart, string> = {
  pts: "PTS", reb: "REB", ast: "AST", threes: "3PM", stl: "STL", blk: "BLK", tov: "TOV", fta: "FTA", pf: "PF", q1p: "1Q PTS", q1r: "1Q REB", q1a: "1Q AST", h1p: "1H PTS",
};

/** Stats the player has a posted prop for, in the order college tabs use. */
export function availableStats(props: readonly PlayerProp[]): StatId[] {
  return [...CORE_STATS, ...STAT_IDS.filter((stat) => !isCoreStat(stat))].filter((stat) => props.some((prop) => prop.stat === stat));
}

/** The stat in words, as it reads in a sentence: "points", "rebounds + assists", "double-doubles". */
export function statNoun(stat: StatId): string {
  const entry = STAT_FAMILIES[stat];
  return entry.noun ?? entry.components.map((part) => PARTS[part]).join(" + ");
}

/** A double-double is a yes or no each night, so it has no average to compare. */
export function hasAverage(stat: StatId): boolean {
  return STAT_FAMILIES[stat].kind !== "yesno";
}

export function isYesNo(stat: StatId): boolean {
  return STAT_FAMILIES[stat].kind === "yesno";
}

/** Whether a rise in the stat reads as good form. */
export function hasForm(stat: StatId): boolean {
  return hasAverage(stat) && !STAT_FAMILIES[stat].lowerIsBetter;
}

export function isStatId(value: unknown): value is StatId {
  return typeof value === "string" && Object.hasOwn(STAT_FAMILIES, value);
}

export function isCoreStat(stat: StatId): stat is CoreStat {
  return (CORE_STATS as readonly StatId[]).includes(stat);
}

/** The groups holding the stats on offer, in menu order. An empty group is left out. */
export function statGroups<T extends StatId>(offered: readonly T[]): { id: StatGroupId; label: string; short: string; stats: T[] }[] {
  const held = new Set<StatId>(offered);
  return STAT_GROUPS.map((group) => ({ ...group, stats: STAT_IDS.filter((stat): stat is T => held.has(stat) && STAT_FAMILIES[stat].group === group.id) })).filter((group) => group.stats.length > 0);
}

/** The stats on offer in menu order. */
export function inMenuOrder<T extends StatId>(offered: readonly T[]): T[] {
  const held = new Set<StatId>(offered);
  return STAT_IDS.filter((stat): stat is T => held.has(stat));
}

/** The stat that sums exactly these fields, if there is one. */
export function sumStat(parts: readonly StatPart[]): StatId | null {
  const wanted = new Set(parts);
  return STAT_IDS.find((stat) => {
    const entry = STAT_FAMILIES[stat];
    return (entry.kind === "sum" || entry.kind === "count") && entry.components.length === wanted.size && entry.components.every((part) => wanted.has(part));
  }) ?? null;
}

function known(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** True when at least two of points, rebounds, assists, steals and blocks reached ten. */
export function isDoubleDouble(game: BoxScoreStats): boolean {
  return getStatValue(game, "DD") === 1;
}

/**
 * The value a game produced for a stat family, or null when the row lacks a
 * field it needs. A yes or no is 1 or 0 so it can be compared with a 0.5 line.
 */
export function getStatValue(game: BoxScoreStats, stat: StatId): number | null {
  const entry = STAT_FAMILIES[stat];
  let total = 0;
  for (const key of entry.components) {
    const value = game[key];
    if (!known(value)) return null;
    if (entry.kind === "yesno") total += value >= 10 ? 1 : 0;
    else if (entry.weights) total += value * (entry.weights[key] ?? 0);
    else total += value;
  }
  if (entry.kind === "yesno") return total >= (entry.tens ?? 2) ? 1 : 0;
  return entry.weights ? total / 10 : total;
}

/** The values of the games that have one, in order. */
export function statValues(games: readonly BoxScoreStats[], stat: StatId): number[] {
  const values: number[] = [];
  for (const game of games) {
    const value = getStatValue(game, stat);
    if (value !== null) values.push(value);
  }
  return values;
}

/** The games that have a value for the stat. */
export function statGames<T extends BoxScoreStats>(games: readonly T[], stat: StatId): T[] {
  return isCoreStat(stat) ? [...games] : games.filter((game) => getStatValue(game, stat) !== null);
}

/** Only the fields a stat is read from. */
export function boxStats(game: BoxScoreStats): BoxScoreStats {
  const out: BoxScoreStats = { pts: game.pts, reb: game.reb, ast: game.ast, threes: game.threes };
  for (const key of EXTRA_PARTS) if (known(game[key])) out[key] = game[key];
  return out;
}

/** "12", "48.6", "35.15" */
export function formatStatValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}

/** "28.5 PTS", "14.5 R+A". A yes or no has only its name. */
export function formatPropLine(line: number, stat: StatId): string {
  return isYesNo(stat) ? STAT_FAMILIES[stat].shortLabel : `${line} ${STAT_FAMILIES[stat].shortLabel}`;
}

/** "Jayson Tatum Over 28.5 PTS" */
export function formatPropTitle(playerName: string, side: "Over" | "Under", line: number, stat: StatId): string {
  return isYesNo(stat) ? `${playerName} ${STAT_FAMILIES[stat].label}` : `${playerName} ${side} ${formatPropLine(line, stat)}`;
}
