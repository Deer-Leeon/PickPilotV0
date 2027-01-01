import { fillUnderPrices, lacksUnderPrice, type PackedBoardRow, type PricedProp } from "@/lib/research/broadcast/boardRowPack";
import type { PlayerFile, PlayerNightFile } from "@/lib/research/broadcast/playerFile";
import { withTimeout } from "../nbaLoadPolicy";

const AT_ONCE = 24;
const KEPT_PLAYERS = 4_000;

/**
 * Under prices and books for a night published before its rows carried them. The
 * featured prop is in the night's rosters and the rest are in each player's
 * file, so only those props are kept. A night that carries its prices is
 * returned as it is. When the files take longer than `wait`, the rows have
 * what has arrived and the downloads go on for the next reader.
 */
export function olderNightPrices({ read, wait }: { read: (name: string) => Promise<Pick<PlayerFile, "props">>; wait: number }) {
  const kept = new Map<string, PricedProp[]>();
  const loading = new Map<string, Promise<void>>();

  const load = (name: string): Promise<void> => {
    if (kept.has(name)) return Promise.resolve();
    let work = loading.get(name);
    if (!work) {
      work = read(name)
        .then(({ props }) => {
          if (kept.size >= KEPT_PLAYERS) kept.clear();
          kept.set(name, props.map(({ stat, line, over, under }) => ({ stat, line, over, under })));
        })
        .catch(() => undefined)
        .finally(() => loading.delete(name));
      loading.set(name, work);
    }
    return work;
  };

  return async ({ matchups, rows, players }: Pick<PlayerNightFile, "matchups" | "rows" | "players">): Promise<PackedBoardRow[]> => {
    if (!rows.some(lacksUnderPrice)) return rows;
    const featured = new Map<string, PricedProp>();
    for (const { rosters } of matchups) {
      for (const entry of [rosters.away, rosters.home].flatMap((side) => [...side.starters, ...side.bench])) {
        if (entry?.featuredProp) featured.set(`${rosters.gameId}|${entry.player.id}`, entry.featuredProp);
      }
    }
    const first = rows.map((row) => {
      const prop = featured.get(`${row.gameId}|${row.id}`);
      return prop ? fillUnderPrices(row, [prop]) : row;
    });
    const queue = first.flatMap((row) => (lacksUnderPrice(row) && players[row.id] ? [players[row.id]!] : []));
    const worker = async () => {
      for (let name = queue.shift(); name; name = queue.shift()) await load(name);
    };
    await withTimeout(Promise.all(Array.from({ length: AT_ONCE }, worker)), wait);
    return first.map((row) => {
      const props = kept.get(players[row.id] ?? "");
      return props ? fillUnderPrices(row, props) : row;
    });
  };
}
