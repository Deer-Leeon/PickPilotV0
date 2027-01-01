/** Letters and digits only, lower case, accents dropped. */
export function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function wordsOf(value: string): string[] {
  const folded = fold(value);
  return folded ? folded.split(" ") : [];
}

const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv", "v"]);

/** Whether a later word of a name is a suffix such as "Jr". */
export function isSuffix(word: string, index: number): boolean {
  return index > 0 && SUFFIXES.has(word);
}
const JOINERS = /[.'’`]/;

/** One way to match a name, with where each of its letters sits in the written name. */
export interface NameWord {
  text: string;
  /** Index in the written name of each letter. Empty for a word that is not written there, such as a nickname. */
  at: readonly number[];
}

/** A stretch of the written name, end excluded. */
export type Span = readonly [start: number, end: number];

function letterOf(char: string): string {
  const code = char.charCodeAt(0);
  if (code < 128) return /[a-z0-9]/i.test(char) ? char.toLowerCase() : "";
  return fold(char).replace(/ /g, "");
}

/** The words of a written name. Apostrophes and full stops join ("De'Aaron" is "deaaron", "A.J." is "aj"); a hyphen keeps both halves and the whole. */
export function nameWords(name: string): NameWord[] {
  const words: NameWord[] = [];
  let offset = 0;
  for (const chunk of name.split(/\s+/)) {
    const start = name.indexOf(chunk, offset);
    offset = start + chunk.length;
    if (!chunk) continue;
    const parts: { text: string; at: number[] }[] = [{ text: "", at: [] }];
    let index = start;
    for (const char of chunk) {
      const letter = letterOf(char);
      const part = parts[parts.length - 1]!;
      if (letter) {
        for (const one of letter) {
          part.text += one;
          part.at.push(index);
        }
      } else if (!JOINERS.test(char) && part.text) {
        parts.push({ text: "", at: [] });
      }
      index += char.length;
    }
    const kept = parts.filter((part) => part.text);
    words.push(...kept);
    if (kept.length > 1) words.push({ text: kept.map((part) => part.text).join(""), at: kept.flatMap((part) => part.at) });
  }
  return words;
}

/** The written words without a suffix, and without the joined form of a hyphenated one. */
export function coreWords(name: string): string[] {
  const words = name
    .split(/[\s\-,/]+/)
    .map((chunk) => fold(chunk.replace(/[.'’`]/g, "")).replace(/ /g, ""))
    .filter(Boolean);
  const core = words.filter((word, index) => !isSuffix(word, index));
  return core.length > 0 ? core : words;
}

export function initialsOf(words: readonly string[]): string {
  return words.map((word) => word[0] ?? "").join("");
}

/** The stretches of the written name that `count` letters of a word cover from `from`. */
export function spansOf(word: NameWord, from: number, count: number): Span[] {
  const spans: [number, number][] = [];
  for (const at of word.at.slice(from, from + count)) {
    const last = spans[spans.length - 1];
    if (last && at - last[1] <= 1) last[1] = at + 1;
    else spans.push([at, at + 1]);
  }
  return spans;
}

/** The name cut into matched and unmatched pieces. */
export function emphasize(name: string, spans: readonly Span[]): { text: string; hit: boolean }[] {
  if (spans.length === 0) return [{ text: name, hit: false }];
  const marked = new Array<boolean>(name.length).fill(false);
  for (const [start, end] of spans) marked.fill(true, start, end);
  const pieces: { text: string; hit: boolean }[] = [];
  for (let index = 0; index < name.length; index++) {
    const last = pieces[pieces.length - 1];
    if (last && last.hit === marked[index]) last.text += name[index];
    else pieces.push({ text: name[index]!, hit: marked[index]! });
  }
  return pieces;
}
