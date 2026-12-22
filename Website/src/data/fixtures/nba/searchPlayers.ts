import { headshotFor } from "./headshots";
import { loadGoatIndex } from "./realMatchupLoad";
import type { SearchPlayer } from "@/lib/search/catalog";
import { savedNbaRevision } from "../../savedNba";

interface Sighting {
  name: string;
  team: string;
  position: string;
  date: string;
}

let cached: SearchPlayer[] | null = null;
let cachedRevision = -1;

/** Every saved player, once, on the club he was last with. Built once. */
export function loadSearchPlayers(): SearchPlayer[] {
  const revision = savedNbaRevision();
  if (cached && cachedRevision === revision) return cached;
  cachedRevision = revision;
  const index = loadGoatIndex();
  const seen = new Map<number, Sighting>();
  const put = (id: number, name: string, team: string, position: string, date: string) => {
    const have = seen.get(id);
    if (!have || date > have.date) seen.set(id, { name, team, position, date });
  };
  for (const [id, rows] of index.logs) {
    const last = rows[rows.length - 1];
    if (last) put(id, last.name, last.team, last.position, last.date);
  }
  for (const lineup of index.lineups.values()) {
    for (const player of lineup.awayPlayers) put(player.playerId, player.name, lineup.away, player.position, lineup.date);
    for (const player of lineup.homePlayers) put(player.playerId, player.name, lineup.home, player.position, lineup.date);
  }
  const players: SearchPlayer[] = [];
  for (const [id, row] of seen) {
    const slug = index.slugs.get(id);
    if (!slug) continue;
    players.push({
      id: slug,
      name: row.name,
      teamId: row.team.toLowerCase(),
      position: row.position,
      headshotKey: headshotFor(id, row.name),
    });
  }
  players.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  cached = players;
  return players;
}
