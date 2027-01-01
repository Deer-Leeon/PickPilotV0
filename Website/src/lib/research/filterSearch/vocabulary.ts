import { PLAYER_ALIASES } from "@/lib/search/aliases";
import { allowedEdits, distance } from "@/lib/search/fuzzy";
import { coreWords, fold } from "@/lib/search/normalize";
import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";
import { RANGE_DEFS, SPLIT_DEFS } from "../logFilters";
import { CLUB_PHRASES } from "./clubs";

/** What a phrase means before its neighbours are read. */
export type Meaning =
  | { kind: "range"; id: string }
  | { kind: "split"; id: string }
  | { kind: "result"; lo: number | null; hi: number | null }
  | { kind: "h2h" }
  | { kind: "club"; clubs: readonly string[] }
  | { kind: "mate"; ids: readonly string[] }
  | { kind: "grade"; lo: number; hi: number; pace: boolean; counts?: "top" | "bottom" }
  | { kind: "seasons"; years: readonly SeasonYear[] }
  | { kind: "op"; op: ">" | ">=" | "<" | "<=" }
  | { kind: "after"; op: ">=" | "<=" }
  | { kind: "mark"; mark: "without" | "with" | "out" | "in" | "versus" | "at" | "defense" | "last" | "games" | "seasons" | "filler" | "break" | "or" };

export interface SearchMate {
  id: string;
  name: string;
}

interface Entry {
  words: readonly string[];
  meaning: Meaning;
}

export type Vocabulary = ReadonlyMap<string, Entry>;

const mark = (name: Extract<Meaning, { kind: "mark" }>["mark"], words: string): [string, Meaning][] => words.split("|").map((word) => [word, { kind: "mark", mark: name }]);
const grade = (words: string, lo: number, hi: number, pace: boolean, counts?: "top" | "bottom"): [string, Meaning][] =>
  words.split("|").map((word) => [word, { kind: "grade", lo, hi, pace, ...(counts ? { counts } : {}) }]);
const all = [OLDER_SEASON, PRIOR_SEASON, DEFAULT_SEASON];
const seasons = (words: string, years: readonly SeasonYear[]): [string, Meaning][] => words.split("|").map((word) => [word, { kind: "seasons", years }]);

const GRAMMAR: readonly [string, Meaning][] = [
  ...grade("top|best|toughest|stingiest", 1, 10, false, "top"),
  ...grade("bottom|worst|softest|weakest|easiest", 21, 30, false, "bottom"),
  ...grade("tough|good|great|elite|strong|hard|stingy|challenging", 1, 10, false),
  ...grade("bad|weak|soft|poor|terrible|awful|easy|favorable|favourable", 21, 30, false),
  ...grade("average|middle|league average", 11, 20, false),
  ...grade("fast|quick|high|up tempo|uptempo", 21, 30, true),
  ...grade("fastest|quickest", 21, 30, true, "bottom"),
  ...grade("slow|low", 1, 10, true),
  ...grade("slowest", 1, 10, true, "top"),
  ...seasons("this season|this year|current season", [DEFAULT_SEASON]),
  ...seasons("last season|last year|previous season|prior season", [PRIOR_SEASON]),
  ...seasons("two seasons ago|two years ago", [OLDER_SEASON]),
  ...seasons("all seasons|every season|all three seasons|three seasons", all),
  ...["over", "more than", "greater than", "above"].map((word): [string, Meaning] => [word, { kind: "op", op: ">" }]),
  ...["under", "less than", "fewer than", "below"].map((word): [string, Meaning] => [word, { kind: "op", op: "<" }]),
  ...["at least", "minimum", "minimum of", "no less than", "no fewer than"].map((word): [string, Meaning] => [word, { kind: "op", op: ">=" }]),
  ...["at most", "max", "maximum", "up to", "no more than"].map((word): [string, Meaning] => [word, { kind: "op", op: "<=" }]),
  ...["plus", "or more", "or better", "and up", "or higher", "or above"].map((word): [string, Meaning] => [word, { kind: "after", op: ">=" }]),
  ...["or less", "or fewer", "or lower", "and under", "or under", "or below", "and below"].map((word): [string, Meaning] => [word, { kind: "after", op: "<=" }]),
  ...["win", "wins", "won", "in wins"].map((word): [string, Meaning] => [word, { kind: "result", lo: 1, hi: null }]),
  ...["loss", "losses", "lost", "in losses"].map((word): [string, Meaning] => [word, { kind: "result", lo: null, hi: -1 }]),
  ...["h2h", "head to head", "this opponent", "tonights opponent", "same opponent"].map((word): [string, Meaning] => [word, { kind: "h2h" }]),
  ...mark("without", "without|no|minus|missing"),
  ...mark("with", "with|alongside"),
  ...mark("out", "out|sits|sitting|sat|dnp|injured|not playing|is out"),
  ...mark("in", "playing|plays|active"),
  ...mark("versus", "vs|versus|against|v|facing"),
  ...mark("at", "at|in"),
  ...mark("defense", "d|def|defense|defence|defenses|defences|defensive|defending"),
  ...mark("last", "last|past|recent|newest|latest"),
  ...mark("games", "games|game|gms"),
  ...mark("seasons", "seasons|years"),
  ...mark("break", "and|then|also"),
  ...mark("or", "or"),
  ...mark("filler", "the|a|an|of|on|for|to|when|where|he|his|him|is|was|only|just|show|me|by|season|player|played|team|teams|opp|opps|opponent|opponents|opposing|rank|ranks|ranked|ranking|rankings|number|nights|night"),
];

/** Names the filter tabs search by, but too loose inside a sentence. */
const LOOSE = new Set(["rank", "ranking", "back"]);

const BASE: Vocabulary = (() => {
  const words = new Map<string, Entry>();
  const add = (phrase: string, meaning: Meaning) => {
    const key = fold(phrase);
    if (key && !words.has(key)) words.set(key, { words: key.split(" "), meaning });
  };
  for (const def of RANGE_DEFS) for (const name of [def.label, def.suggested ?? "", ...def.aliases]) if (!LOOSE.has(name)) add(name, { kind: "range", id: def.id });
  for (const def of SPLIT_DEFS) for (const name of [def.label, ...def.aliases]) if (!LOOSE.has(name)) add(name, { kind: "split", id: def.id });
  for (const [phrase, meaning] of GRAMMAR) add(phrase, meaning);
  for (const [phrase, clubs] of CLUB_PHRASES) if (phrase.length > 2) add(phrase, { kind: "club", clubs });
  return words;
})();

/** Clubs on their own, for the word after "vs", where "min" is Minnesota and "la" is a club. */
export const CLUB_WORDS: Vocabulary = new Map([...CLUB_PHRASES].map(([phrase, clubs]) => [phrase, { words: phrase.split(" "), meaning: { kind: "club", clubs } }]));

/** The teammates in this drawer, by full name, surname, first name and nickname. A shared name lists everyone it fits. */
export function mateWords(mates: readonly SearchMate[]): Vocabulary {
  const names = new Map<string, Set<string>>();
  for (const mate of mates) {
    const core = coreWords(mate.name);
    for (const name of [fold(mate.name.replace(/[.'’`]/g, "")), core.join(" "), core.at(-1) ?? "", core[0] ?? "", core.slice(1).join(" "), ...(PLAYER_ALIASES[mate.name] ?? [])]) {
      if (name) names.set(name, (names.get(name) ?? new Set()).add(mate.id));
    }
  }
  return new Map([...names].map(([name, ids]) => [name, { words: name.split(" "), meaning: { kind: "mate", ids: [...ids] } }]));
}

/** Filters, grammar and clubs first, so a teammate called "Home" cannot hide the chip. */
export function vocabularyFor(mates: Vocabulary): Vocabulary {
  return new Map([...mates, ...BASE]);
}

/** Words that start a filter's name but mean something else alone. */
const NO_PREFIX = new Set(["rest", "play", "line", "points per"]);
const LONGEST = 5;

function slips(typed: string, word: string): number | null {
  if (typed === word) return 0;
  const limit = word.length < 4 ? 0 : Math.min(2, allowedEdits(typed.length));
  if (limit === 0 || (typed[0] !== word[0] && typed.length < 6)) return null;
  const edits = distance(typed, word, limit);
  return edits <= limit ? edits : null;
}

/** The meaning of the longest phrase that starts here. Exact beats a half-typed name, which beats a typo. */
export function readPhrase(typed: readonly string[], vocabulary: Vocabulary): { meaning: Meaning; length: number } | null {
  for (let length = Math.min(LONGEST, typed.length); length > 0; length--) {
    const said = typed.slice(0, length);
    const exact = vocabulary.get(said.join(" "));
    if (exact) return { meaning: exact.meaning, length };
    const half = halfTyped(said, length === typed.length, vocabulary);
    if (half) return { meaning: half, length };
    let best: { meaning: Meaning; edits: number } | null = null;
    for (const entry of vocabulary.values()) {
      if (entry.words.length !== length) continue;
      let edits = 0;
      for (let index = 0; index < length && edits < 9; index++) edits += slips(said[index]!, entry.words[index]!) ?? 9;
      if (edits < 9 && (!best || edits < best.edits)) best = { meaning: entry.meaning, edits };
    }
    if (best) return { meaning: best.meaning, length };
  }
  return null;
}

/** A name still being typed: "restri", or "pick and ro" at the end of the query. Null when it could be two filters. */
function halfTyped(said: readonly string[], atEnd: boolean, vocabulary: Vocabulary): Meaning | null {
  const text = said.join(" ");
  const last = said.at(-1)!;
  if (text.length < 4 || NO_PREFIX.has(text) || (said.length > 1 && (!atEnd || last.length < 2))) return null;
  const hits = [...vocabulary].filter(([phrase, entry]) => phrase.startsWith(text) && (entry.meaning.kind === "range" || entry.meaning.kind === "split"));
  const near = hits.filter(([phrase]) => phrase.length - text.length <= 2);
  for (const group of [near, hits]) {
    const ids = new Set(group.map(([, entry]) => (entry.meaning as { id: string }).id));
    if (ids.size === 1) return group[0]![1].meaning;
  }
  return null;
}
