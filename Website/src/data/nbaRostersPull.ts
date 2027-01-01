import { savedRostersFromPages, type SavedRosterPlayer } from "./fixtures/nba/realRosters";
import { nextCursor } from "./fixtures/nba/realGoat";

export function activeRostersUrl(cursor?: number): string {
  const url = new URL("https://api.balldontlie.io/nba/v1/players/active");
  url.searchParams.set("per_page", "100");
  if (cursor) url.searchParams.set("cursor", String(cursor));
  return url.toString();
}

/** Every page of the active roster, or null when a page did not arrive. */
export async function fetchActiveRosters(get: (url: string) => Promise<unknown | null>): Promise<SavedRosterPlayer[] | null> {
  const pages: unknown[] = [];
  let cursor: number | undefined;
  for (let guard = 0; guard < 20; guard += 1) {
    const body = await get(activeRostersUrl(cursor));
    if (body === null) return null;
    pages.push(body);
    const next = nextCursor(body);
    if (!next) return savedRostersFromPages(pages);
    cursor = next;
  }
  return null;
}
