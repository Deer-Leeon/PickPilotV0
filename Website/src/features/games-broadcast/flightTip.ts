import type { Game } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { formatSpread } from "@/lib/research/odds";
import { arenaCode, formatMiles } from "./map";
import { getFlightDistanceMiles, getTimezoneDeltaLabel } from "./nba-arenas";

export interface FlightTip {
  title: string;
  detail: string;
}

/** The hover line for a game. A missing spread or total is left out. */
export function flightTip(game: Game): FlightTip {
  const away = game.away.team.abbr;
  const home = game.home.team.abbr;
  const parts = [formatTipTime(game.startsAt)];
  const awayLine = game.markets.spread.away.line;
  const homeLine = game.markets.spread.home.line;
  if (awayLine !== null && homeLine !== null && (awayLine < 0 || homeLine < 0)) {
    const favourite = homeLine < 0 ? home : away;
    const line = homeLine < 0 ? homeLine : awayLine;
    parts.push(`${favourite} ${formatSpread(line)}`);
  }
  const total = game.markets.total.over.line;
  if (total !== null) parts.push(`O/U ${total}`);
  const awayArena = arenaCode(away);
  const homeArena = arenaCode(home);
  if (awayArena && homeArena) parts.push(`${formatMiles(getFlightDistanceMiles(awayArena, homeArena))} mi`);
  return { title: `${away} @ ${home}`, detail: parts.join(" · ") };
}

export interface FlightTravel {
  miles: string;
  shift: string;
}

/** "−2h TZ" reads as how far the home floor sits from the visitor's clock. */
export function formatTravelShift(shift: string): string {
  if (shift === "Same TZ") return "Same zone";
  const hours = Number(shift.replace("h TZ", ""));
  if (!Number.isFinite(hours) || hours === 0) return "Same zone";
  const span = Math.abs(hours);
  return hours > 0 ? `${span}h ahead` : `${span}h back`;
}

/** Miles and time-zone shift for the chosen flight. */
export function flightTravel(game: Game): FlightTravel | null {
  const awayArena = arenaCode(game.away.team.abbr);
  const homeArena = arenaCode(game.home.team.abbr);
  if (!awayArena || !homeArena) return null;
  const miles = formatMiles(getFlightDistanceMiles(awayArena, homeArena));
  const shift = getTimezoneDeltaLabel(awayArena, homeArena, new Date(game.startsAt));
  return { miles: `${miles} mi`, shift: formatTravelShift(shift) };
}
