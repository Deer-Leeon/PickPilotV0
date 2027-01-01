import type { StatId } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import { BOARD_SAMPLE_NAMES, type BoardSample } from "@/lib/research/broadcast/boardSample";
import { defenseGroupLabel, type DefenseGroup } from "@/lib/research/oppRanks";
import { STAT_FAMILIES, sumStat } from "@/lib/research/stats";
import { DAY_OFFSET_WORDS, FILLER_WORDS, HOT_WORDS, MONTH_WORDS, POSITION_CODES, POSITION_WORDS, SAMPLE_WORDS, STAT_WORDS, STATUS_WORDS, VERSUS_WORDS, WEEKDAY_SHORT, WEEKDAY_WORDS } from "./aliases";
import { distance } from "./fuzzy";
import { fold } from "./normalize";

export type QueryStatus = keyof typeof STATUS_WORDS;

/** One understood part of a query, shown as a chip. */
export interface QueryChip {
  kind: "stat" | "position" | "day" | "status" | "hot" | "sample";
  label: string;
  /** The query with this part taken out. */
  without: string;
  /** On a day counted from today: the query with that day written as a date. */
  dated?: string;
  /** The same without a typed stat. */
  datedWithoutStat?: string;
}

export interface ParsedQuery {
  /** The words left for names. */
  names: string[];
  /** The two sides when a word such as "vs" split them. */
  sides: [string[], string[]] | null;
  stat: StatId | null;
  position: DefenseGroup | null;
  day: string | null;
  status: QueryStatus | null;
  hot: boolean;
  sample: BoardSample | null;
  chips: QueryChip[];
}

interface Token {
  text: string;
  /** The written word it came from. */
  source: number;
}

type Meaning =
  | { kind: "stat"; value: StatId }
  | { kind: "position"; value: DefenseGroup }
  | { kind: "status"; value: QueryStatus }
  | { kind: "hot" }
  | { kind: "sample"; value: BoardSample }
  | { kind: "day"; value: string; label: string; relative?: true };

const PHRASES = new Map<string, Meaning>();
for (const [stat, words] of Object.entries(STAT_WORDS)) for (const word of words) PHRASES.set(word, { kind: "stat", value: stat as StatId });
for (const [group, words] of Object.entries(POSITION_WORDS)) for (const word of words) PHRASES.set(word, { kind: "position", value: group as DefenseGroup });
for (const [status, words] of Object.entries(STATUS_WORDS)) for (const word of words) PHRASES.set(word, { kind: "status", value: status as QueryStatus });
for (const [sample, words] of Object.entries(SAMPLE_WORDS)) for (const word of words) PHRASES.set(word, { kind: "sample", value: sample as BoardSample });
for (const word of HOT_WORDS) PHRASES.set(word, { kind: "hot" });
const LONGEST = Math.max(...[...PHRASES.keys()].map((phrase) => phrase.split(" ").length));

const STATUS_LABEL: Record<QueryStatus, string> = { live: "Live", final: "Final", scheduled: "Upcoming" };
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function utc(date: string): Date {
  return new Date(`${date}T12:00:00Z`);
}

function shift(date: string, days: number): string {
  const day = utc(date);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/** The date with that month and day nearest to `today`. */
function nearestDate(month: number, day: number, today: string): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const year = Number(today.slice(0, 4));
  const options = [year - 1, year, year + 1]
    .map((y) => new Date(Date.UTC(y, month - 1, day, 12)))
    .filter((date) => date.getUTCMonth() === month - 1)
    .sort((a, b) => Math.abs(a.getTime() - utc(today).getTime()) - Math.abs(b.getTime() - utc(today).getTime()));
  return options[0]?.toISOString().slice(0, 10) ?? null;
}

function dayNumber(text: string | undefined): number | null {
  const match = text ? /^(\d{1,2})(st|nd|rd|th)?$/.exec(text) : null;
  return match ? Number(match[1]) : null;
}

function monthOf(text: string | undefined): number {
  return text ? MONTH_WORDS.findIndex((words) => words.includes(text)) + 1 : 0;
}

/** The coming weekday, today included. Past the last night with players it is the latest one before. */
function weekdayDate(index: number, today: string, last?: string | null): string {
  const ahead = (index - utc(today).getUTCDay() + 7) % 7;
  const coming = shift(today, ahead);
  return last && coming > last && ahead > 0 ? shift(today, ahead - 7) : coming;
}

function readDay(texts: readonly string[], at: number, today: string, crowded: boolean, last?: string | null): { meaning: Meaning; length: number } | null {
  const text = texts[at]!;
  const next = texts[at + 1];
  const day = (value: string | null, label?: string, length = 1) => (value ? { meaning: { kind: "day", value, label: label ?? formatWeekdayDate(value), ...(label ? { relative: true as const } : {}) } as Meaning, length } : null);
  const offset = DAY_OFFSET_WORDS[text];
  if (offset !== undefined) return day(shift(today, offset), offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : "Yesterday");
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return day(text);
  const slash = /^(\d{1,2})\/(\d{1,2})$/.exec(text);
  if (slash) return day(nearestDate(Number(slash[1]), Number(slash[2]), today));
  const month = monthOf(text);
  if (month && dayNumber(next)) return day(nearestDate(month, dayNumber(next)!, today), undefined, 2);
  const after = monthOf(next);
  if (after && dayNumber(text)) return day(nearestDate(after, dayNumber(text)!, today), undefined, 2);
  let weekday = WEEKDAY_WORDS.findIndex((words) => words.includes(text));
  if (weekday < 0 && crowded) weekday = (WEEKDAY_SHORT as readonly string[]).indexOf(text);
  return weekday >= 0 ? day(weekdayDate(weekday, today, last), WEEKDAYS[weekday]) : null;
}

function tokenize(sources: readonly string[]): Token[] {
  return sources.flatMap((source, index) => {
    const raw = source.toLowerCase();
    if (raw === "@") return [{ text: "at", source: index }];
    if (/^\d{1,2}\/\d{1,2}$/.test(raw) || /^\d{4}-\d{2}-\d{2}$/.test(raw)) return [{ text: raw, source: index }];
    const folded = fold(raw.replace(/[.'’`]/g, ""));
    return folded ? folded.split(" ").map((text) => ({ text, source: index })) : [];
  });
}

function combo(a: StatId, b: StatId): StatId | null {
  if (a === b) return a;
  const counts = [a, b].every((stat) => STAT_FAMILIES[stat].kind === "count" || STAT_FAMILIES[stat].kind === "sum");
  return counts ? sumStat([...STAT_FAMILIES[a].components, ...STAT_FAMILIES[b].components]) : null;
}

/** A long stat or day word with one slip, when no name holds that word. */
function slipped(text: string, today: string, last?: string | null): Meaning | null {
  if (text.length < 6) return null;
  for (const [phrase, meaning] of PHRASES) {
    if ((meaning.kind === "stat" || meaning.kind === "position" || meaning.kind === "sample") && phrase.length >= 6 && !phrase.includes(" ") && distance(text, phrase, 1) <= 1) return meaning;
  }
  for (const word of ["tomorrow", "yesterday", ...WEEKDAY_WORDS.map((words) => words[0]!)]) {
    if (word.length >= 6 && distance(text, word, 1) <= 1) return readDay([word], 0, today, false, last)?.meaning ?? null;
  }
  return null;
}

function labelOf(meaning: Meaning): string {
  switch (meaning.kind) {
    case "stat":
      return STAT_FAMILIES[meaning.value].label;
    case "position": {
      const label = defenseGroupLabel(meaning.value);
      return label[0]!.toUpperCase() + label.slice(1);
    }
    case "status":
      return STATUS_LABEL[meaning.value];
    case "hot":
      return "Best hit rates";
    case "sample":
      return BOARD_SAMPLE_NAMES[meaning.value];
    case "day":
      return meaning.label;
  }
}

export interface ParseOptions {
  /** The night "today" and "tomorrow" count from. */
  today: string;
  /** The last night that has players. A weekday after it means the one before. */
  lastNight?: string | null;
  /** Whether a name holds this word whole. Such a word stays a name when nothing else is typed. */
  isName?: (word: string) => boolean;
  /** Whether some name starts with this word. Such a word is never read as a misspelled stat. */
  startsName?: (word: string) => boolean;
}

/** Splits a query into the names and the parts that narrow them. */
export function parseQuery(query: string, { today, lastNight, isName = () => false, startsName = () => false }: ParseOptions): ParsedQuery {
  const sources = query.trim().split(/\s+/).filter(Boolean);
  const tokens = tokenize(sources);
  const texts = tokens.map((token) => token.text);
  const crowded = tokens.length > 1;

  const found: { meaning: Meaning; from: number; length: number }[] = [];
  const used = new Set<number>();
  for (let at = 0; at < texts.length; ) {
    let hit = readDay(texts, at, today, crowded, lastNight);
    for (let length = Math.min(LONGEST, texts.length - at); !hit && length > 0; length--) {
      const meaning = PHRASES.get(texts.slice(at, at + length).join(" "));
      if (meaning) hit = { meaning, length };
    }
    const text = texts[at]!;
    if (!hit && crowded && POSITION_CODES[text]) hit = { meaning: { kind: "position", value: POSITION_CODES[text] }, length: 1 };
    if (!hit && !isName(text) && !startsName(text)) {
      const meaning = slipped(text, today, lastNight);
      if (meaning) hit = { meaning, length: 1 };
    }
    if (hit) {
      found.push({ meaning: hit.meaning, from: at, length: hit.length });
      for (let index = at; index < at + hit.length; index++) used.add(index);
      at += hit.length;
    } else at++;
  }

  const rest = texts.filter((_, index) => !used.has(index));
  const named = rest.some((text) => !FILLER_WORDS.has(text) && !VERSUS_WORDS.has(text));
  // A lone word that is also somebody's name is searched as that name.
  const kept = found.filter((part) => {
    if (named || part.length > 1 || !isName(texts[part.from]!)) return true;
    used.delete(part.from);
    return false;
  });

  const parsed: ParsedQuery = { names: [], sides: null, stat: null, position: null, day: null, status: null, hot: false, sample: null, chips: [] };
  const chips = new Map<Meaning["kind"], { meaning: Meaning; sources: Set<number> }>();
  for (const part of kept) {
    let meaning = part.meaning;
    const earlier = chips.get(meaning.kind);
    if (meaning.kind === "stat" && parsed.stat) meaning = { kind: "stat", value: combo(parsed.stat, meaning.value) ?? meaning.value };
    const from = earlier?.sources ?? new Set<number>();
    for (let index = part.from; index < part.from + part.length; index++) from.add(tokens[index]!.source);
    chips.set(meaning.kind, { meaning, sources: from });
    if (meaning.kind === "stat") parsed.stat = meaning.value;
    else if (meaning.kind === "position") parsed.position = meaning.value;
    else if (meaning.kind === "day") parsed.day = meaning.value;
    else if (meaning.kind === "status") parsed.status = meaning.value;
    else if (meaning.kind === "sample") parsed.sample = meaning.value;
    else parsed.hot = true;
  }
  const dated = (drop: ReadonlySet<number>, date: string, also: ReadonlySet<number> = new Set()) => {
    const [, month, dayOf] = date.split("-").map(Number);
    const written = `${MONTH_WORDS[month! - 1]![0]} ${dayOf}`;
    return sources.flatMap((source, index) => (drop.has(index) ? (index === Math.min(...drop) ? [written] : []) : also.has(index) ? [] : [source])).join(" ");
  };
  const statWords = chips.get("stat")?.sources;
  parsed.chips = [...chips.values()].map(({ meaning, sources: drop }) => ({
    kind: meaning.kind,
    label: labelOf(meaning),
    without: sources.filter((_, index) => !drop.has(index)).join(" "),
    ...(meaning.kind === "day" && meaning.relative ? { dated: dated(drop, meaning.value), datedWithoutStat: dated(drop, meaning.value, statWords) } : {}),
  }));

  const left = texts.filter((_, index) => !used.has(index));
  const meaningful = left.filter((text) => !FILLER_WORDS.has(text) || isName(text));
  const words = meaningful.length > 0 || parsed.chips.length > 0 ? meaningful : left;
  const split = words.findIndex((text) => VERSUS_WORDS.has(text));
  parsed.names = words.filter((text) => !VERSUS_WORDS.has(text));
  if (split > 0) {
    const before = words.slice(0, split);
    const after = words.slice(split + 1).filter((text) => !VERSUS_WORDS.has(text));
    if (after.length > 0) parsed.sides = [before, after];
  }
  return parsed;
}
