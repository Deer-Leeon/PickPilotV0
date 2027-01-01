import { average } from "@/lib/research/sample";
import { packAppearances, type SearchAppearances } from "@/lib/search/searchTarget";
import { DEFAULT_SEASON } from "@/lib/season";
import { savedNbaRevision } from "../../savedNba";
import { played } from "./realGoat";
import { rosterIds } from "./realRoster";
import { loadRealResearchInput, savedPlayerNightDates } from "./realResearchLoad";
import { loadRealGames } from "./realSchedule";

let cached: SearchAppearances | null = null;
let cachedRevision = -1;

/** Every Players night of the season each player is listed on, with his average minutes. Built once. */
export function loadSearchAppearances(): SearchAppearances {
  const revision = savedNbaRevision();
  if (cached && cachedRevision === revision) return cached;
  cachedRevision = revision;
  const input = loadRealResearchInput();
  const nights = savedPlayerNightDates();
  const games = loadRealGames(DEFAULT_SEASON).filter((game) => nights.has(game.date));
  const rosters = rosterIds(games, input);
  const minutes = new Map<string, number>();
  for (const [vendorId, slug] of input.index.slugs) {
    const minutesPlayed = (input.index.logs.get(vendorId) ?? []).flatMap((row) => (row.season === DEFAULT_SEASON && played(row.min) && row.min !== null ? [row.min] : []));
    const mean = average(minutesPlayed);
    if (mean !== null) minutes.set(slug, mean);
  }
  const known = new Set(input.index.slugs.values());
  cached = packAppearances(
    games.map((game, index) => ({
      id: game.id,
      date: game.date,
      startsAt: game.startsAt,
      awayId: game.away.team.id,
      homeId: game.home.team.id,
      // A lineup entry with no saved player has no chart to open.
      players: rosters[index]!.filter((id) => known.has(id)),
    })),
    minutes,
  );
  return cached;
}
