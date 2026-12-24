/** How many Eastern days of fetched pages to keep. Older pages are rebuilt from the saved files. */
export const LIVE_KEEP_DAYS = 2;

function pageDate(key: string, gameDate: (vendorId: number) => string | null): string | null {
  const dated = key.match(/(\d{4}-\d{2}-\d{2})/);
  if (dated) return dated[1] ?? null;
  const props = key.match(/^props:(?:live|opening):(\d+)$/);
  if (props) return gameDate(Number(props[1]));
  const lineups = key.match(/^lineups:refresh:(\d+)$/);
  if (lineups) return gameDate(Number(lineups[1]));
  return null;
}

/**
 * True when this fetched page is still needed. Game pages stay, because shot
 * zones read the team ids from them. Other undated pages, such as injuries, stay too.
 * An opening prop page can go once that game's price from before tip is saved.
 */
export function keepLivePage(
  key: string,
  oldest: string,
  gameDate: (vendorId: number) => string | null,
  openingKept: (vendorId: number) => boolean = () => true,
): boolean {
  if (key.startsWith("games:")) return true;
  const opening = key.match(/^props:opening:(\d+)$/);
  if (opening && !openingKept(Number(opening[1]))) return false;
  const date = pageDate(key, gameDate);
  return date === null || date >= oldest;
}
