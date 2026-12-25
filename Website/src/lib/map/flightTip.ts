import type { Game } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { formatSpread } from "@/lib/research/odds";
import { getFlightDistanceMiles, getTimezoneDeltaLabel } from "@/lib/arenas";
import { collegeTrip } from "./collegeMap";
import { arenaCode, formatMiles } from "./projection";

export interface FlightTip {
  title: string;
  detail: string;
}

/** The hover line for a game. A missing spread or total is left out. */
export function flightTip(game: Game): FlightTip {
  const away = game.away.team.abbr;
  const home = game.home.team.abbr;
  const parts = [formatTipTime(game.startsAt)];
  const markets = game.markets;
  const awayLine = markets?.spread.away.line ?? null;
  const homeLine = markets?.spread.home.line ?? null;
  if (awayLine !== null && homeLine !== null && (awayLine < 0 || homeLine < 0)) {
    const favourite = homeLine < 0 ? home : away;
    const line = homeLine < 0 ? homeLine : awayLine;
    parts.push(`${favourite} ${formatSpread(line)}`);
  }
  const total = markets?.total.over.line ?? null;
  if (total !== null) parts.push(`O/U ${total}`);
  if (game.leagueId === "cbb") {
    const trip = collegeTrip(game);
    if (trip) parts.push(`${formatMiles(trip.miles)} mi`);
  } else {
    const awayArena = arenaCode(away);
    const homeArena = arenaCode(home);
    if (awayArena && homeArena) parts.push(`${formatMiles(getFlightDistanceMiles(awayArena, homeArena))} mi`);
  }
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

/** "+2h TZ" -> "2 hours ahead", how far the home floor's clock sits from the visitor's. */
function shiftPhrase(shift: string): string {
  const hours = Number(shift.replace("h TZ", ""));
  if (shift === "Same TZ" || !Number.isFinite(hours) || hours === 0) return "same time zone";
  const span = Math.abs(hours);
  return `${span} ${span === 1 ? "hour" : "hours"} ${hours > 0 ? "ahead" : "back"}`;
}

/**
 * The visitor's trip in one line: "NYK to BOS · 188 mi · same time zone".
 * Miles and time zones only. Null when either team has no arena.
 */
export function travelLine(game: Game): string | null {
  if (game.leagueId === "cbb") {
    const trip = collegeTrip(game);
    if (!trip) return null;
    return `${game.away.team.abbr} to ${game.home.team.abbr} · ${formatMiles(trip.miles)} mi · ${shiftPhrase(trip.shift)}`;
  }
  const away = arenaCode(game.away.team.abbr);
  const home = arenaCode(game.home.team.abbr);
  if (!away || !home) return null;
  const miles = formatMiles(getFlightDistanceMiles(away, home));
  return `${away} to ${home} · ${miles} mi · ${shiftPhrase(getTimezoneDeltaLabel(away, home, new Date(game.startsAt)))}`;
}

/** Miles and time-zone shift for the chosen flight. */
export function flightTravel(game: Game): FlightTravel | null {
  if (game.leagueId === "cbb") {
    const trip = collegeTrip(game);
    if (!trip) return null;
    return { miles: `${formatMiles(trip.miles)} mi`, shift: formatTravelShift(trip.shift) };
  }
  const awayArena = arenaCode(game.away.team.abbr);
  const homeArena = arenaCode(game.home.team.abbr);
  if (!awayArena || !homeArena) return null;
  const miles = formatMiles(getFlightDistanceMiles(awayArena, homeArena));
  const shift = getTimezoneDeltaLabel(awayArena, homeArena, new Date(game.startsAt));
  return { miles: `${miles} mi`, shift: formatTravelShift(shift) };
}
