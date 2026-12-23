import type { PlayerResearch } from "@/data/types";
import { fromPlayerFile, type PlayerFile, type PlayerNightBoard } from "@/lib/research/broadcast/playerFile";
import { dataRoutes } from "@/lib/routes";

const running = new Map<string, Promise<unknown>>();

/** One request per address at a time, so a tap joins the prefetch its hover started. Null when it did not load. */
function load<T>(url: string): Promise<T | null> {
  const have = running.get(url);
  if (have) return have as Promise<T | null>;
  const work = fetch(url)
    .then((response) => (response.ok ? (response.json() as Promise<T>) : null))
    .catch(() => null)
    .finally(() => running.delete(url));
  running.set(url, work);
  return work;
}

export function loadNightBoard(league: string, date: string, version: string): Promise<PlayerNightBoard | null> {
  return load(dataRoutes.night(league, date, version));
}

export function loadPlayerFiles(league: string, date: string, version: string, playerId: string): Promise<PlayerFile[] | null> {
  return load(dataRoutes.player(league, date, version, playerId));
}

/** The files as the chart reads them, with the night's game and rosters put back. */
export function researchFrom(files: readonly PlayerFile[], night: Parameters<typeof fromPlayerFile>[1]): PlayerResearch[] {
  return files.flatMap((file) => fromPlayerFile(file, night) ?? []);
}
