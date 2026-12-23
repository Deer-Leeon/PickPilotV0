import type { StandOut } from "./standOut";

/**
 * Several lists with each finding written once. Most of a game's findings hold
 * for several samples, so a list is the places of its findings in `items`.
 */
export interface PackedStandOuts {
  items: StandOut[];
  lists: Record<string, number[]>;
}

export function packStandOuts(lists: Readonly<Record<string, readonly StandOut[]>>): PackedStandOuts {
  const places = new Map<string, number>();
  const items: StandOut[] = [];
  const place = (item: StandOut) => {
    const key = JSON.stringify(item);
    const at = places.get(key) ?? items.push(item) - 1;
    places.set(key, at);
    return at;
  };
  return { lists: Object.fromEntries(Object.entries(lists).map(([key, list]) => [key, list.map(place)])), items };
}

/** One list again. A key with no list is empty. */
export function standOutsIn({ items, lists }: PackedStandOuts, key: string): StandOut[] {
  return (lists[key] ?? []).flatMap((at) => items[at] ?? []);
}
