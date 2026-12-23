import type { SearchPlayer } from "@/lib/search/catalog";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";

/** The name and photo the page can show before that night's roster has arrived. */
export interface PendingPlayer {
  id: string;
  name: string;
  position: string;
  headshotKey: string | null;
}

/**
 * Who the address named, from the lists already on the page. The performer
 * row wins when that is who was tapped. A missing name stays missing: the
 * player currently on screen is never used as a stand-in.
 */
export function pendingPlayer(
  id: string,
  performers: readonly Pick<BoardRow, "id" | "name" | "position" | "headshotKey">[],
  catalog: readonly Pick<SearchPlayer, "id" | "name" | "position" | "headshotKey">[],
): PendingPlayer | null {
  const row = performers.find((item) => item.id === id) ?? catalog.find((item) => item.id === id);
  if (!row) return null;
  return { id: row.id, name: row.name, position: row.position, headshotKey: row.headshotKey };
}

/** The night the address names. Tonight is left out of the URL. */
export function urlNightDate(queryDate: string | null, today: string): string {
  return queryDate ?? today;
}
