import { PLAYER_ALIASES, TEAM_ALIASES } from "./aliases";
import { allowedEdits, distance, skeleton, soundKey } from "./fuzzy";
import { coreWords, initialsOf, isSuffix, nameWords, spansOf, wordsOf, type NameWord, type Span } from "./normalize";

/** How well one typed word fits. Exact and prefix always beat a slip. */
export const EXACT = 100;
export const PREFIX = 80;
export const INSIDE = 55;
export const SLIP = 45;

export interface WordFit {
  score: number;
  /** Where in the word the fit starts and how many letters it covers. */
  from: number;
  count: number;
}

interface Known {
  text: string;
  sound: string;
  bones: string;
}

const known = new Map<string, Known>();

function know(text: string): Known {
  let entry = known.get(text);
  if (!entry) {
    entry = { text, sound: soundKey(text), bones: skeleton(text) };
    known.set(text, entry);
  }
  return entry;
}

function fitOf(typed: Known, word: Known): WordFit | null {
  const a = typed.text;
  const b = word.text;
  if (a === b) return { score: EXACT, from: 0, count: b.length };
  if (b.startsWith(a)) return { score: PREFIX + Math.round((10 * a.length) / b.length), from: 0, count: a.length };
  if (a.length < 3) return null;
  const inside = b.indexOf(a);
  if (inside > 0) return { score: INSIDE, from: inside, count: a.length };
  const limit = allowedEdits(a.length);
  if (limit === 0) return null;
  const whole = { from: 0, count: b.length };
  if (typed.sound === word.sound) return { score: SLIP + 5, ...whole };
  const edits = distance(a, b, limit);
  if (edits <= limit) return { score: SLIP - (edits - 1) * 8, ...whole };
  if (a.length >= 5 && b.length > a.length) {
    if (typed.sound.length >= 4 && word.sound.startsWith(typed.sound)) return { score: SLIP - 5, from: 0, count: a.length };
    if (distance(a, b, 1, true) <= 1) return { score: SLIP - 10, from: 0, count: a.length };
  }
  if (a.length >= 5 && typed.bones.length >= 3 && typed.bones === word.bones && distance(typed.sound, word.sound, 2) <= 2) return { score: SLIP - 12, ...whole };
  return null;
}

/** Fits for one typed word, worked out once per distinct word of the names. */
export type Fitter = (word: string) => WordFit | null;

export function fitter(token: string): Fitter {
  const typed = know(token);
  const seen = new Map<string, WordFit | null>();
  return (word) => {
    let fit = seen.get(word);
    if (fit === undefined) {
      fit = fitOf(typed, know(word));
      seen.set(word, fit);
    }
    return fit;
  };
}

/** A name ready to match. */
export interface NameKey {
  words: readonly NameWord[];
  /** Other names, each as its words. */
  aliases: readonly (readonly string[])[];
  /** Words that match only when typed whole, such as a club's abbreviation. */
  codes: readonly string[];
  initials: string;
  /** The whole name without spaces, for "jaysontatum". */
  joined: NameWord;
}

function aliasWords(aliases: readonly string[] | undefined): string[][] {
  return (aliases ?? []).map(wordsOf).filter((words) => words.length > 0);
}

function joinWords(words: readonly NameWord[]): NameWord {
  const kept: NameWord[] = [];
  let end = -1;
  for (const word of words) {
    if ((word.at[0] ?? 0) <= end) continue;
    kept.push(word);
    end = word.at[word.at.length - 1] ?? end;
  }
  return { text: kept.map((word) => word.text).join(""), at: kept.flatMap((word) => word.at) };
}

export function playerKey(name: string): NameKey {
  const words = nameWords(name);
  return { words, aliases: aliasWords(PLAYER_ALIASES[name]), codes: [], initials: initialsOf(coreWords(name)), joined: joinWords(words) };
}

export function teamKey(team: { abbr: string; city: string; nickname: string; fullName: string }): NameKey {
  const name = `${team.city} ${team.nickname}`;
  const words = nameWords(name);
  const aliases = aliasWords(TEAM_ALIASES[team.fullName]);
  const short = aliases.filter((alias) => alias.length === 1 && alias[0]!.length <= 3).map((alias) => alias[0]!);
  return {
    words,
    aliases: aliases.filter((alias) => !(alias.length === 1 && alias[0]!.length <= 3)),
    codes: [wordsOf(team.abbr).join(""), ...short],
    initials: initialsOf(coreWords(name)),
    joined: joinWords(words),
  };
}

export interface NameFit {
  score: number;
  spans: Span[];
}

/** The best fit of one typed word in a name. */
export function fitName(key: NameKey, token: string, fit: Fitter): NameFit | null {
  let best: NameFit | null = null;
  const offer = (score: number, spans: Span[] = []) => {
    if (!best || score > best.score) best = { score, spans };
  };
  for (const [index, word] of key.words.entries()) {
    // "j" is not a search for every junior.
    if (isSuffix(word.text, index) && token !== word.text) continue;
    const found = fit(word.text);
    if (found) offer(found.score, spansOf(word, found.from, found.count));
  }
  if (key.codes.includes(token)) offer(EXACT);
  if (token.length >= 2 && key.initials === token) offer(PREFIX + 5);
  for (const alias of key.aliases) {
    if (alias.length === 1) {
      const found = fit(alias[0]!);
      // A nickname's middle is rarely what was meant.
      if (found && found.score !== INSIDE) offer(found.score - 2);
    } else if (alias.join("") === token) offer(EXACT);
  }
  if (!best && token.length >= 6 && key.joined.text.startsWith(token)) offer(PREFIX - 5, spansOf(key.joined, 0, token.length));
  return best;
}

/** A nickname of several words found whole in the query, with the positions it used. */
export function phraseIn(key: NameKey, tokens: readonly string[]): { start: number; length: number } | null {
  for (const alias of key.aliases) {
    if (alias.length < 2) continue;
    for (let start = 0; start + alias.length <= tokens.length; start++) {
      const whole = alias.every((word, index) => {
        const token = tokens[start + index]!;
        return token === word || (index === alias.length - 1 && start + index === tokens.length - 1 && token.length >= 2 && word.startsWith(token));
      });
      if (whole) return { start, length: alias.length };
    }
  }
  return null;
}

/** Every typed word must fit. Null when one does not. */
export function fitAll(key: NameKey, tokens: readonly string[], fits: readonly Fitter[]): NameFit | null {
  if (tokens.length === 0) return null;
  const phrase = phraseIn(key, tokens);
  let total = 0;
  const spans: Span[] = [];
  for (let index = 0; index < tokens.length; index++) {
    if (phrase && index >= phrase.start && index < phrase.start + phrase.length) {
      total += EXACT;
      continue;
    }
    const found = fitName(key, tokens[index]!, fits[index]!);
    if (!found) return null;
    total += found.score;
    spans.push(...found.spans);
  }
  return { score: total / tokens.length, spans };
}
