import { PLAYER_ALIASES } from "@/lib/search/aliases";
import { allowedEdits, distance } from "@/lib/search/fuzzy";
import { fold } from "@/lib/search/normalize";
import type { FilterChip } from "../logFilters";
import type { SearchMate } from "./vocabulary";

const startsWord = (text: string, query: string) => ` ${text}`.includes(` ${query}`);

/** 0 is the exact name, then the start of a word, then a nickname, then a typo. Null is no match. */
function score(names: readonly string[], nicknames: readonly string[], query: string): number | null {
  if (names.includes(query) || nicknames.includes(query)) return 0;
  if (names.some((name) => startsWord(name, query))) return 1;
  if (nicknames.some((name) => startsWord(name, query))) return 2;
  const limit = Math.min(2, allowedEdits(query.length));
  if (limit === 0) return null;
  const close = [...names, ...nicknames].flatMap((name) => [name, ...name.split(" ")]).some((word) => word.length >= 4 && distance(query, word, limit) <= limit);
  return close ? 3 : null;
}

function ranked<T>(items: readonly T[], query: string, namesOf: (item: T) => { names: string[]; nicknames: string[] }): T[] {
  const needle = fold(query);
  if (!needle) return [];
  const hits = items.flatMap((item, index) => {
    const { names, nicknames } = namesOf(item);
    const value = score(names, nicknames, needle);
    return value === null ? [] : [{ item, index, value }];
  });
  const exact = hits.some((hit) => hit.value < 3);
  return hits.filter((hit) => !exact || hit.value < 3).sort((a, b) => a.value - b.value || a.index - b.index).map((hit) => hit.item);
}

/** The chips a query names, best first. A typo counts only when nothing else matched. */
export function matchChips(chips: readonly FilterChip[], query: string): FilterChip[] {
  return ranked(chips, query, (chip) => ({ names: [fold(chip.label)], nicknames: chip.aliases.map(fold) }));
}

export function matchTeammates<T extends SearchMate>(mates: readonly T[], query: string): T[] {
  return ranked(mates, query, (mate) => ({ names: [fold(mate.name)], nicknames: (PLAYER_ALIASES[mate.name] ?? []).map(fold) }));
}
