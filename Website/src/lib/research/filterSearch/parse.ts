import { DEFAULT_SEASON, OLDER_SEASON, PRIOR_SEASON, type SeasonYear } from "@/lib/season";
import { RANGE_BY_ID } from "../logFilters";
import { bindValues, boundToken, type Bounds, type Part } from "./bind";
import { lex, seasonOfYears, type Lexeme } from "./lex";
import { CLUB_WORDS, mateWords, readPhrase, vocabularyFor, type Meaning, type SearchMate } from "./vocabulary";

export interface ParsedQuery {
  /** Saved filter tokens, in the order typed. */
  tokens: string[];
  /** Seasons named. Null leaves the seasons alone. */
  seasons: SeasonYear[] | null;
  count: number | null;
  /** Words it could not read, as typed. */
  unknown: string[];
  /** A name that fits two or more people or clubs. Nobody is picked. */
  unclear: { text: string; options: string[] }[];
  /** Teammates named without With or Without. */
  mentioned: string[];
}

const SEASON_LIST = [DEFAULT_SEASON, PRIOR_SEASON, OLDER_SEASON] as const;

/** Reads a typed phrase such as "away vs top 10 defense 30+ min". It never picks between two people, and it reports every word it did not use. */
export function parseQuery(query: string, { mates, tonight }: { mates: readonly SearchMate[]; tonight: string }): ParsedQuery {
  const names = mateWords(mates);
  const vocabulary = vocabularyFor(names);
  const lexemes = lex(query);
  const parts: Part[] = [];
  const out: ParsedQuery = { tokens: [], seasons: null, count: null, unknown: [], unclear: [], mentioned: [] };
  const years = new Set<SeasonYear>();
  /** Tokens that are not ranges, each with the place it was typed. */
  const placed: { at: number; token: string }[] = [];
  let side: "without" | "with" | null = null;
  let sideWord = "";
  let carried: "without" | "with" | null = null;
  let place: "versus" | "at" | null = null;
  let op: { op: ">" | ">=" | "<" | "<="; text: string } | null = null;
  let at = 0;

  const put = (part: Part) => parts.push(part);
  const token = (value: string) => {
    placed.push({ at: parts.length, token: value });
    put({ kind: "other" });
  };
  const words = (from: number): string[] => {
    const run: string[] = [];
    for (let index = from; index < lexemes.length; index++) {
      const lexeme = lexemes[index]!;
      if (lexeme.kind !== "word") break;
      run.push(lexeme.text);
    }
    return run;
  };
  const meaningAt = (from: number): { meaning: Meaning; length: number } | null => {
    const run = words(from);
    return run.length > 0 ? readPhrase(run, vocabulary) : null;
  };
  const isMark = (from: number, name: string) => {
    const next = meaningAt(from)?.meaning;
    return next?.kind === "mark" && next.mark === name;
  };
  /** A "no" that nothing after it could use. */
  const dropSide = () => {
    if (side === "without") out.unknown.push(sideWord);
    side = null;
  };
  const dropOp = () => {
    if (op) out.unknown.push(op.text);
    op = null;
  };

  const number = (lexeme: Extract<Lexeme, { kind: "number" }>) => {
    const { value, text } = lexeme;
    const after = meaningAt(at);
    if (isMark(at, "games") && !op && Number.isInteger(value) && value >= 1 && value <= 99) {
      at += after!.length;
      out.count = value;
      put({ kind: "break" });
      return;
    }
    let said = op?.op ?? (lexeme.plus ? ">=" : null);
    if (after?.meaning.kind === "after") {
      said = after.meaning.op;
      at += after.length;
    }
    const written = op ? `${op.text} ${text}` : text;
    op = null;
    const bounds: Bounds = said === ">" || said === ">=" ? { lo: value, hi: null } : said === "<" || said === "<=" ? { lo: null, hi: value } : { lo: value, hi: lexeme.ranked ? value : null };
    put({ kind: "value", bounds: { ...bounds, strict: said === ">" || said === "<" }, text: written, open: !lexeme.ranked, ranked: lexeme.ranked });
  };

  const mate = (ids: readonly string[], text: string) => {
    let chosen: "without" | "with" | null = side ?? carried;
    if (isMark(at, "out") || isMark(at, "in")) {
      chosen = isMark(at, "out") ? "without" : "with";
      at += meaningAt(at)!.length;
    }
    side = null;
    carried = chosen;
    if (ids.length > 1) out.unclear.push({ text, options: [...ids] });
    else if (chosen) token(`${chosen === "with" ? "with" : "out"}:${ids[0]}`);
    else out.mentioned.push(ids[0]!);
  };

  const club = (clubs: readonly string[], text: string) => {
    if (place === "at") token("away");
    if (clubs.length > 1) out.unclear.push({ text, options: [...clubs] });
    else token(`opp:${clubs[0]}`);
  };

  const marked = (name: Extract<Meaning, { kind: "mark" }>["mark"], text: string) => {
    if (name === "without" || name === "with") {
      dropSide();
      side = name;
      sideWord = text;
      return;
    }
    if (name === "break") {
      put({ kind: "break" });
      return;
    }
    if (name === "versus" || name === "at") {
      place = name;
      return;
    }
    if (name === "or") {
      // Two clubs are the one thing a game can match either of.
      if (!placed.at(-1)?.token.startsWith("opp:") || meaningAt(at)?.meaning.kind !== "club") out.unknown.push(text);
      return;
    }
    if (name === "last") {
      const next = lexemes[at];
      if (next?.kind !== "number" || !Number.isInteger(next.value) || next.value < 1 || next.value > 99) {
        out.unknown.push(text);
        return;
      }
      at += 1;
      if (isMark(at, "seasons")) {
        at += 1;
        SEASON_LIST.slice(0, next.value).forEach((year) => years.add(year));
        return;
      }
      if (isMark(at, "games")) at += 1;
      out.count = next.value;
      put({ kind: "break" });
      return;
    }
    if (name === "defense") {
      const before = [...parts].reverse().find((part) => part.kind !== "other");
      if (before?.kind === "filter" && before.id !== "pace" && RANGE_BY_ID.get(before.id)?.range === "rank" && !isBreakLast(parts)) return;
      let ahead = at;
      while (isMark(ahead, "versus") || isMark(ahead, "at") || isMark(ahead, "filler")) ahead += meaningAt(ahead)!.length;
      const next = meaningAt(ahead)?.meaning;
      const section = next?.kind === "range" ? RANGE_BY_ID.get(next.id)?.section : undefined;
      if (section === "play" || section === "zone" || (next?.kind === "range" && (next.id === "dvp" || next.id === "pullUp"))) return;
      put({ kind: "filter", id: "defRtg", bounds: null });
      return;
    }
    if (name === "out" || name === "in" || name === "seasons") out.unknown.push(text);
  };

  while (at < lexemes.length) {
    const lexeme = lexemes[at]!;
    if (lexeme.kind !== "word") {
      at += 1;
      place = null;
      if (lexeme.kind === "compare") {
        dropOp();
        op = { op: lexeme.op, text: lexeme.op };
        continue;
      }
      if (lexeme.kind === "number") number(lexeme);
      if (lexeme.kind === "range") put({ kind: "value", bounds: { lo: lexeme.lo, hi: lexeme.hi }, text: lexeme.text, open: false, ranked: lexeme.text.includes("#") });
      if (lexeme.kind === "season") years.add(lexeme.year);
      if (lexeme.kind === "break") put({ kind: "break" });
      else {
        dropSide();
        carried = null;
      }
      continue;
    }
    const run = words(at);
    const special = side || carried ? readPhrase(run, names) : place ? readPhrase(run, CLUB_WORDS) : null;
    const plain = readPhrase(run, vocabulary);
    const found = special && (!plain || special.length >= plain.length) && !(plain?.meaning.kind === "mark" && special.length === plain.length) ? special : plain;
    if (!found) {
      dropOp();
      out.unknown.push(side ? `${sideWord} ${lexeme.text}` : lexeme.text);
      side = null;
      place = null;
      put({ kind: "break" });
      at += 1;
      continue;
    }
    const text = run.slice(0, found.length).join(" ");
    at += found.length;
    const { meaning } = found;
    if (meaning.kind === "mark") {
      marked(meaning.mark, text);
      if (meaning.mark !== "versus" && meaning.mark !== "at" && meaning.mark !== "filler") place = null;
      if (meaning.mark !== "break" && meaning.mark !== "filler") carried = null;
      continue;
    }
    if (meaning.kind === "op") {
      dropOp();
      op = { op: meaning.op, text };
      continue;
    }
    if (meaning.kind === "mate") {
      mate(meaning.ids, text);
      place = null;
      continue;
    }
    carried = null;
    if (side === "without") {
      if (meaning.kind === "split" && meaning.id === "blowout") token("noblowout");
      else out.unknown.push(`${sideWord} ${text}`);
      side = null;
      place = null;
      continue;
    }
    side = null;
    if (meaning.kind === "range") put({ kind: "filter", id: meaning.id, bounds: null });
    if (meaning.kind === "split") token(meaning.id);
    if (meaning.kind === "result") put({ kind: "filter", id: "margin", bounds: { lo: meaning.lo, hi: meaning.hi } });
    if (meaning.kind === "h2h") {
      if (tonight) token(`opp:${tonight}`);
      else out.unknown.push(text);
    }
    if (meaning.kind === "club") club(meaning.clubs, text);
    if (meaning.kind === "seasons") meaning.years.forEach((year) => years.add(year));
    if (meaning.kind === "after") out.unknown.push(text);
    if (meaning.kind === "grade") {
      const next = lexemes[at];
      const size = meaning.counts && next?.kind === "number" && !next.plus && Number.isInteger(next.value) && next.value >= 1 && next.value <= 30 ? next.value : null;
      if (size !== null) at += 1;
      const bounds = size === null ? { lo: meaning.lo, hi: meaning.hi } : meaning.counts === "top" ? { lo: 1, hi: size } : { lo: 31 - size, hi: 30 };
      put({ kind: "grade", bounds, pace: meaning.pace, text: size === null ? text : `${text} ${size}` });
    }
    place = null;
  }
  dropSide();
  dropOp();

  const bound = bindValues(parts);
  for (const loose of bound.loose) {
    const pair = /^(\d\d)\s*-\s*(\d\d)$/.exec(loose);
    const year = pair ? seasonOfYears(Number(pair[1]), Number(pair[2])) : null;
    if (year !== null) years.add(year);
    else out.unknown.push(loose);
  }
  const ranges = bound.parts.flatMap((part, index) => (part.kind === "filter" ? [{ at: index, token: boundToken(part.id, part.bounds) }] : []));
  out.tokens = [...new Set([...placed, ...ranges].sort((a, b) => a.at - b.at).map((item) => item.token))];
  out.seasons = years.size > 0 ? [...years].sort() : null;
  return out;
}

function isBreakLast(parts: readonly Part[]): boolean {
  return parts.at(-1)?.kind === "break";
}
