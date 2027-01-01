import type { TeamNight } from "./oppFilterRanks";

export interface DefenseRatingRow {
  date: string;
  team: string;
  playerId: number;
  defRating: number | null;
}

export interface MinuteRow {
  date: string;
  team: string;
  playerId: number;
  min: number | null;
}

export interface PaceRow {
  date: string;
  team: string;
  pace: number | null;
}

export interface AttemptRow {
  date: string;
  team: string;
  away: string;
  home: string;
  fg3a: number | null;
  fta: number | null;
  min: number | null;
}

export interface PullRow {
  date: string;
  team: string;
  pullFgm: number | null;
  pullFga: number | null;
}

export interface ZoneAttemptRow {
  date: string;
  team: string;
  zone: string;
  fgm: number;
  fga: number;
}

function nightKey(date: string, team: string): string {
  return `${date}|${team}`;
}

/** Minutes-weighted team defensive rating for each club-game. */
export function defenseRatingNights(advanced: readonly DefenseRatingRow[], minutes: readonly MinuteRow[]): TeamNight[] {
  const mins = new Map(minutes.map((row) => [`${row.date}|${row.team}|${row.playerId}`, row.min]));
  const totals = new Map<string, { date: string; team: string; weighted: number; minutes: number }>();
  for (const row of advanced) {
    if (row.defRating === null) continue;
    const min = mins.get(`${row.date}|${row.team}|${row.playerId}`);
    if (min === null || min === undefined || min <= 0) continue;
    const key = nightKey(row.date, row.team);
    const total = totals.get(key) ?? { date: row.date, team: row.team, weighted: 0, minutes: 0 };
    total.weighted += row.defRating * min;
    total.minutes += min;
    totals.set(key, total);
  }
  return [...totals.values()].flatMap((row) => (row.minutes > 0 ? [{ date: row.date, team: row.team, value: row.weighted / row.minutes }] : []));
}

/** Team pace for each club-game, from the median of players who have one. */
export function paceNights(rows: readonly PaceRow[]): TeamNight[] {
  const byGame = new Map<string, { date: string; team: string; values: number[] }>();
  for (const row of rows) {
    if (row.pace === null || row.pace < 80 || row.pace > 130) continue;
    const key = nightKey(row.date, row.team);
    const game = byGame.get(key) ?? { date: row.date, team: row.team, values: [] };
    game.values.push(row.pace);
    byGame.set(key, game);
  }
  return [...byGame.values()].map((game) => {
    const sorted = [...game.values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const value = sorted.length % 2 === 0 ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2 : (sorted[mid] ?? 0);
    return { date: game.date, team: game.team, value };
  });
}

/** Attempts allowed: the other club's made-game totals. */
export function allowedAttemptNights(rows: readonly AttemptRow[], key: "fg3a" | "fta"): TeamNight[] {
  const totals = new Map<string, { date: string; team: string; value: number }>();
  for (const row of rows) {
    if (row.min === null || row.min <= 0) continue;
    const value = row[key];
    if (value === null) continue;
    const opponent = row.team === row.away ? row.home : row.away;
    const id = nightKey(row.date, opponent);
    const total = totals.get(id) ?? { date: row.date, team: opponent, value: 0 };
    total.value += value;
    totals.set(id, total);
  }
  return [...totals.values()];
}

/** Pull-up field-goal percentage allowed, from every opponent who faced that team. */
export function pullUpNights(rows: readonly PullRow[], games: readonly { date: string; away: string; home: string }[]): TeamNight[] {
  const sides = new Map(games.map((game) => [`${game.date}|${game.away}`, game.home]));
  for (const game of games) sides.set(`${game.date}|${game.home}`, game.away);
  const totals = new Map<string, { date: string; team: string; fgm: number; fga: number }>();
  for (const row of rows) {
    if (row.pullFga === null || row.pullFgm === null || row.pullFga <= 0) continue;
    const opponent = sides.get(`${row.date}|${row.team}`);
    if (!opponent) continue;
    const id = nightKey(row.date, opponent);
    const total = totals.get(id) ?? { date: row.date, team: opponent, fgm: 0, fga: 0 };
    total.fgm += row.pullFgm;
    total.fga += row.pullFga;
    totals.set(id, total);
  }
  return [...totals.values()].flatMap((row) => (row.fga > 0 ? [{ date: row.date, team: row.team, value: (row.fgm / row.fga) * 100 }] : []));
}

/** Field-goal percentage allowed in one saved zone. */
export function zoneNights(rows: readonly ZoneAttemptRow[], zone: string, games: readonly { date: string; away: string; home: string }[]): TeamNight[] {
  const sides = new Map<string, string>();
  for (const game of games) {
    sides.set(`${game.date}|${game.away}`, game.home);
    sides.set(`${game.date}|${game.home}`, game.away);
  }
  const totals = new Map<string, { date: string; team: string; fgm: number; fga: number }>();
  for (const row of rows) {
    if (row.zone !== zone || row.fga <= 0) continue;
    const opponent = sides.get(`${row.date}|${row.team}`);
    if (!opponent) continue;
    const id = nightKey(row.date, opponent);
    const total = totals.get(id) ?? { date: row.date, team: opponent, fgm: 0, fga: 0 };
    total.fgm += row.fgm;
    total.fga += row.fga;
    totals.set(id, total);
  }
  return [...totals.values()].flatMap((row) => (row.fga > 0 ? [{ date: row.date, team: row.team, value: (row.fgm / row.fga) * 100 }] : []));
}
