/**
 * Edits between two words, where a swap of neighbours is one edit. Stops
 * early and returns `limit + 1` once the words are further apart than that.
 * With `prefix`, `typed` is compared with the start of `word` only.
 */
export function distance(typed: string, word: string, limit: number, prefix = false): number {
  const rows = typed.length;
  const cols = prefix ? Math.min(word.length, rows + limit) : word.length;
  if (!prefix && Math.abs(rows - cols) > limit) return limit + 1;
  if (prefix && cols < rows - limit) return limit + 1;
  let before: number[] = [];
  let previous = Array.from({ length: cols + 1 }, (_, col) => col);
  for (let row = 1; row <= rows; row++) {
    const current = [row];
    let low = row;
    for (let col = 1; col <= cols; col++) {
      const cost = typed[row - 1] === word[col - 1] ? 0 : 1;
      let value = Math.min(previous[col]! + 1, current[col - 1]! + 1, previous[col - 1]! + cost);
      if (row > 1 && col > 1 && typed[row - 1] === word[col - 2] && typed[row - 2] === word[col - 1]) value = Math.min(value, before[col - 2]! + 1);
      current.push(value);
      if (value < low) low = value;
    }
    if (low > limit) return limit + 1;
    before = previous;
    previous = current;
  }
  if (!prefix) return Math.min(previous[cols]!, limit + 1);
  let best = limit + 1;
  for (let col = Math.max(1, rows - limit); col <= cols; col++) best = Math.min(best, previous[col]!);
  return best;
}

/** How many slips a typed word of this length may hold. Short words allow none. */
export function allowedEdits(length: number): number {
  if (length < 4) return 0;
  if (length < 7) return 1;
  return length < 11 ? 2 : 3;
}

/** A rough spelling of how a name sounds: "jokich" and "jokic" share one. */
export function soundKey(word: string): string {
  return word
    .replace(/^(kn|gn|wr|ps)/, (pair) => pair[1]!)
    .replace(/^x/, "z")
    .replace(/ph/g, "f")
    .replace(/sch|tch|ch|sh|zh/g, "c")
    .replace(/ck|q/g, "k")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/gh|th/g, (pair) => (pair === "gh" ? "g" : "t"))
    .replace(/x/g, "ks")
    .replace(/z/g, "s")
    .replace(/v/g, "f")
    .replace(/y/g, "i")
    .replace(/ou|oo|w/g, "u")
    .replace(/ae|ai|ay|ei|ey|ie/g, "e")
    .replace(/(.)\1+/g, "$1")
    .replace(/(.)h/g, "$1");
}

/** The consonants of a sound key, for names spelled by ear. */
export function skeleton(word: string): string {
  const key = soundKey(word).replace(/c/g, "k");
  return (key.slice(0, 1) + key.slice(1).replace(/[aeiou]/g, "")).replace(/(.)\1+/g, "$1");
}
