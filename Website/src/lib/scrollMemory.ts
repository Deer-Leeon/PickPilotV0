/** Where each page was scrolled to, by page and scroller, oldest first. */
export type ScrollStore = Readonly<Record<string, number>>;

/** Pages remembered at most. The oldest is forgotten first. */
export const SCROLL_MEMORY_LIMIT = 50;

/** One scroller on one page: its path and query, and a name for the scroller. */
export function scrollKey(place: string, scroller: string): string {
  return `${place}|${scroller}`;
}

/** Remembers a position. The page moves to the newest end, and the oldest past the limit drop off. */
export function rememberScroll(store: ScrollStore, key: string, top: number): ScrollStore {
  const entries = Object.entries(store).filter(([entry]) => entry !== key);
  entries.push([key, Math.max(0, Math.round(top))]);
  return Object.fromEntries(entries.slice(-SCROLL_MEMORY_LIMIT));
}

/** The remembered position, or null for a page not seen before. */
export function recalledScroll(store: ScrollStore, key: string): number | null {
  return Object.hasOwn(store, key) ? store[key] : null;
}

/** Reads a stored memory. Anything unreadable is an empty memory, never an error. */
export function parseScrollStore(raw: string | null): ScrollStore {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1])));
  } catch {
    return {};
  }
}
