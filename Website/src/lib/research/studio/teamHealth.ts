import type { InjuryStatus } from "@/data/types";

/** How much of a listed player's minutes count against the club. Out is the whole figure. */
export const HEALTH_WEIGHT: Record<InjuryStatus, number> = {
  OUT: 1,
  DOUBTFUL: 0.75,
  QUESTIONABLE: 0.5,
  PROBABLE: 0.25,
};

/**
 * Weighed minutes on the report.
 * A null minute is left out. An empty report, and a report with no minute figures, are null.
 */
export function weighedMinutes(entries: readonly { status: InjuryStatus; minutes: number | null }[]): number | null {
  let sum = 0;
  let counted = 0;
  for (const entry of entries) {
    if (entry.minutes === null) continue;
    counted += 1;
    sum += entry.minutes * HEALTH_WEIGHT[entry.status];
  }
  return counted === 0 ? null : sum;
}

/**
 * Bar length from 0 to 1, on the larger of the two clubs.
 * Null when this club has no figure. Both empty leaves both bars without a length.
 */
export function meterFill(weighed: number | null, other: number | null): number | null {
  if (weighed === null) return null;
  const scale = Math.max(weighed, other ?? 0);
  if (scale === 0) return 0;
  return weighed / scale;
}

/** "67.4 min", or "32 min" when the tenth is zero. */
export function formatWeighedMinutes(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)} min`;
}

/** Soonest game that has not started. If there is none, the most recent saved game. */
export function clubGame<T extends { date: string; startsAt: string; status: string }>(
  games: readonly T[],
  plays: (game: T) => boolean,
): T | null {
  const mine = games.filter(plays);
  const upcoming = mine
    .filter((game) => game.status === "scheduled")
    .sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt));
  if (upcoming[0]) return upcoming[0];
  const recent = [...mine].sort((a, b) => b.date.localeCompare(a.date) || b.startsAt.localeCompare(a.startsAt));
  return recent[0] ?? null;
}
