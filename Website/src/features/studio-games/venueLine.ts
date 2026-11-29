import type { Game } from "@/data/types";
import { getFlightDistanceMiles, getTimezoneDeltaLabel, NBA_ARENAS, type NbaTeamAbbr } from "@/lib/arenas";

/** Venue, the visitor's miles, and the time-zone shift. Miles drop out when an arena is unknown. */
export function venueLine(game: Game): string {
  const place = `${game.venue.name} · ${game.venue.city}`;
  const away = arena(game.away.team.abbr);
  const home = arena(game.home.team.abbr);
  if (!away || !home) return place;
  const miles = getFlightDistanceMiles(away, home).toLocaleString("en-US");
  const shift = getTimezoneDeltaLabel(away, home, new Date(game.startsAt));
  return `${place} · ${miles} mi · ${shift}`;
}

function arena(abbr: string): NbaTeamAbbr | null {
  return abbr in NBA_ARENAS ? (abbr as NbaTeamAbbr) : null;
}
