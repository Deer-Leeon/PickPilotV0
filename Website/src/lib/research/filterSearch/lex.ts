import { fold } from "@/lib/search/normalize";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";

/** The smallest pieces of a typed phrase. */
export type Lexeme =
  | { kind: "word"; text: string }
  | { kind: "number"; value: number; plus: boolean; ranked: boolean; text: string }
  | { kind: "range"; lo: number; hi: number; text: string }
  | { kind: "season"; year: SeasonYear }
  | { kind: "compare"; op: ">" | ">=" | "<" | "<=" }
  | { kind: "break" };

const NUM = String.raw`#?(-?\d+(?:\.\d+)?)%?`;
const BETWEEN = new RegExp(String.raw`^(?:between|from)\s+${NUM}\s*(?:and|to|-)\s*${NUM}(?![a-z0-9/])`);
const RANGE = new RegExp(String.raw`^${NUM}\s*(?:-|to\s)\s*${NUM}(?![a-z0-9/])`);
/** A number with its unit stuck on: "30min", "20pts". "3pa" is a name, so one digit splits only before a unit. */
const STUCK = /^(\d+(?:\.\d+)?)(?=(?:mins?|minutes|pts|points|asts?|assists|rebs?|rebounds|fga|fta|usg|usage|drives|fouls|games)\b)/;
const SEASON = /^(?:20)?(2[456])\s?\/\s?(?:20)?(2[567])(?!\d)|^20(2[456])\s?-\s?(?:20)?(2[567])(?!\d)/;
const SEASON_YEARS: readonly SeasonYear[] = [OLDER_SEASON, PRIOR_SEASON, DEFAULT_SEASON];

/** The season two neighbouring years name, such as 24 and 25. */
export function seasonOfYears(first: number, second: number): SeasonYear | null {
  return second === first + 1 ? (SEASON_YEARS.find((year) => year % 100 === first) ?? null) : null;
}

function tidy(query: string): string {
  return query
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/['’`]/g, "")
    .replace(/\bw\/o\b/g, "without")
    .replace(/\bw\//g, "with ")
    .replace(/\b1[ -]?(?:on|v)[ -]?1\b/g, "iso")
    .replace(/\b(?:3|three)[ -]?(?:pt|point)(?=s?\b)/g, "3pt")
    .replace(/\b3[ -]?pointers?\b/g, "threes")
    .replace(/\b(top|bottom|best|worst|last|past)(\d+)\b/g, "$1 $2")
    .replace(/\bl(\d{1,2})\b/g, "last $1");
}

/** Cuts a query into words, numbers, ranges, seasons and breaks. */
export function lex(query: string): Lexeme[] {
  const out: Lexeme[] = [];
  let rest = tidy(query);
  const take = (length: number) => {
    rest = rest.slice(length);
  };
  while ((rest = rest.trimStart())) {
    const season = SEASON.exec(rest);
    const year = season ? seasonOfYears(Number(season[1] ?? season[3]), Number(season[2] ?? season[4])) : null;
    if (season && year !== null) {
      out.push({ kind: "season", year });
      take(season[0].length);
      continue;
    }
    const range = BETWEEN.exec(rest) ?? RANGE.exec(rest);
    if (range) {
      const [a, b] = [Number(range[1]), Number(range[2])];
      out.push({ kind: "range", lo: Math.min(a, b), hi: Math.max(a, b), text: range[0].trim() });
      take(range[0].length);
      continue;
    }
    const compare = /^[<>]=?/.exec(rest);
    if (compare) {
      out.push({ kind: "compare", op: compare[0] as ">" });
      take(compare[0].length);
      continue;
    }
    const number = STUCK.exec(rest) ?? /^#?(-?\d+(?:\.\d+)?)%?(\s?\+)?(?![a-z0-9])/.exec(rest) ?? /^(\d+(?:\.\d+)?)(\+)(?=[a-z])/.exec(rest);
    if (number) {
      out.push({ kind: "number", value: Number(number[1]), plus: Boolean(number[2]), ranked: number[0].startsWith("#"), text: number[0].trim() });
      take(number[0].length);
      continue;
    }
    const word = /^[a-z0-9]+/.exec(rest);
    if (word) {
      out.push({ kind: "word", text: fold(word[0]) });
      take(word[0].length);
      continue;
    }
    if (/^[,;&|]/.test(rest)) out.push({ kind: "break" });
    else if (rest.startsWith("@")) out.push({ kind: "word", text: "at" });
    take(1);
  }
  return out;
}
