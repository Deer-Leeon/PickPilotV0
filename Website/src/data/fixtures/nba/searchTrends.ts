import { pickTrending, type SearchTrendNight, type TrendGame, type TrendPlayer } from "@/lib/search/trending";
import { DEFAULT_SEASON } from "@/lib/season";
import { loadGoatIndex } from "./realMatchupLoad";
import { played } from "./realGoat";
import { loadRealGames } from "./realSchedule";
import { loadSearchPlayers } from "./searchPlayers";
import { savedNbaRevision } from "../../savedNba";

let cached: SearchTrendNight[] | null = null;
let cachedRevision = -1;

function series(): TrendPlayer[] {
  const index = loadGoatIndex();
  const vendorBySlug = new Map<string, number>();
  for (const [vendorId, slug] of index.slugs) vendorBySlug.set(slug, vendorId);
  const players: TrendPlayer[] = [];
  for (const player of loadSearchPlayers()) {
    const vendorId = vendorBySlug.get(player.id);
    if (vendorId === undefined) continue;
    const games: TrendGame[] = [];
    for (const row of index.logs.get(vendorId) ?? []) {
      if (row.season !== DEFAULT_SEASON || !played(row.min) || row.min === null) continue;
      games.push({ date: row.date, min: row.min, pts: row.pts, reb: row.reb, ast: row.ast });
    }
    if (games.length === 0) continue;
    players.push({ id: player.id, teamId: player.teamId, abbr: player.teamId.toUpperCase(), games });
  }
  return players;
}

/** One list per night. Built once from the saved logs. Ten rows show; a few extra stay so Recent can repeat some. */
export function loadSearchTrends(): SearchTrendNight[] {
  const revision = savedNbaRevision();
  if (cached && cachedRevision === revision) return cached;
  cachedRevision = revision;
  const players = series();
  const teamsByDate = new Map<string, Set<string>>();
  for (const game of loadRealGames(DEFAULT_SEASON)) {
    const teams = teamsByDate.get(game.date) ?? new Set<string>();
    teams.add(game.away.team.id);
    teams.add(game.home.team.id);
    teamsByDate.set(game.date, teams);
  }
  const nights: SearchTrendNight[] = [];
  for (const [date, teams] of teamsByDate) {
    const picks = pickTrending(players, teams, date);
    if (picks.length === 0) continue;
    nights.push({ date, players: picks.map(({ id, detail }) => ({ id, detail })) });
  }
  nights.sort((a, b) => a.date.localeCompare(b.date));
  cached = nights;
  return nights;
}
