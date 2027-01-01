import { distance, soundKey } from "./fuzzy";
import type { NameKey } from "./match";
import type { SlateIndex } from "./slateIndex";

const SUGGESTIONS = 3;

/** How far a typed text is from a name, from 0 (the same) to 1. */
function apart(text: string, sound: string, key: NameKey, limit: number): number {
  let best = 1;
  const gap = (a: string, b: string) => {
    const edits = distance(a, b, limit);
    return edits <= limit ? edits / Math.max(a.length, b.length) : 1;
  };
  for (const word of [key.joined.text, ...key.words.map((entry) => entry.text)]) {
    const heard = soundKey(word);
    const far = Math.min(gap(text, word), sound.length >= 4 ? gap(sound, heard) : 1);
    // People rarely miss the first sound, so a name that starts otherwise must be closer.
    if (far <= (heard[0] === sound[0] ? 0.4 : 0.25)) best = Math.min(best, far);
  }
  return best;
}

/** The names nearest to a query that matched nothing. */
export function closestNames(text: string, index: SlateIndex): string[] {
  if (text.length < 3) return [];
  const joined = text.replace(/ /g, "");
  const sound = soundKey(joined);
  const limit = Math.max(2, Math.floor(joined.length / 2));
  const names = [
    ...index.clubs.map((club) => ({ name: club.team.nickname, key: club.key, weight: 0 })),
    ...index.players.map((player) => ({ name: player.name, key: player.key, weight: (player.row ? 0 : 0.05) - (player.minutes ?? 0) / 1000 })),
  ];
  return names
    .flatMap((entry) => {
      const gap = apart(joined, sound, entry.key, limit);
      return gap < 1 ? [{ name: entry.name, gap: gap + entry.weight }] : [];
    })
    .sort((a, b) => a.gap - b.gap)
    .slice(0, SUGGESTIONS)
    .map((entry) => entry.name);
}
