import type { Game, SlateDate, Team } from "@/data/types";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import schedule from "./real-schedule.json";
import bdlLines from "./real-bdl-lines.json";
import savedLines from "./real-lines.json";
import { marketsFromSaved, type SavedGameLine } from "./realLines";
import { NBA_TEAMS } from "./teams";

/** One game in the saved BallDontLie schedule. Scores are null unless the game is final. */
export interface RealScheduleRow {
  date: string;
  startsAt: string;
  status: "final" | "scheduled" | "postponed";
  away: string;
  home: string;
  awayScore: number | null;
  homeScore: number | null;
  /** Absent on the original 2026-27 rows. 2025-26 rows carry 2025. */
  season?: number;
}

/** A scheduled or postponed row keeps no score, including a vendor's 0–0. A final 0 stays. */
export function shownScore(status: RealScheduleRow["status"], score: number | null): number | null {
  if (status !== "final" || typeof score !== "number" || Number.isNaN(score)) return null;
  return score;
}

function standing(tally: ReadonlyMap<string, { wins: number; losses: number }>, abbr: string): { wins: number; losses: number } {
  return { ...(tally.get(abbr) ?? { wins: 0, losses: 0 }) };
}

/**
 * Schedule rows become Games. Records count earlier finals in this file only:
 * a game on the same night does not change the record, and a postponed or
 * scheduled game is not a loss. A saved line is used as posted. A game with
 * no saved line has no markets, and no total is filled in from the score.
 */
export function buildRealGames(
  rows: readonly RealScheduleRow[],
  teams: readonly Team[],
  lines: readonly SavedGameLine[] = [],
  fallback: readonly SavedGameLine[] = [],
): Game[] {
  const byAbbr = new Map(teams.map((team) => [team.abbr, team]));
  const sorted = [...rows].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.away.localeCompare(b.away) || a.home.localeCompare(b.home),
  );
  const tally = new Map<string, { wins: number; losses: number }>();
  const games: Game[] = [];
  let index = 0;

  while (index < sorted.length) {
    const date = sorted[index]?.date;
    if (!date) break;
    const night: RealScheduleRow[] = [];
    while (index < sorted.length && sorted[index]?.date === date) {
      const row = sorted[index];
      if (row) night.push(row);
      index += 1;
    }
    const built: Game[] = [];
    for (const row of night) {
      const away = byAbbr.get(row.away);
      const home = byAbbr.get(row.home);
      if (!away || !home) continue;
      const id = `${away.id}-${home.id}`;
      const odds = lines.find((line) => line.date === row.date && line.id === id);
      const saved = odds ?? fallback.find((line) => line.date === row.date && line.id === id);
      built.push({
        id,
        leagueId: "nba",
        date: row.date,
        startsAt: row.startsAt,
        status: row.status,
        network: "",
        venue: home.venue ?? { name: home.city, city: home.city },
        away: { team: away, record: standing(tally, away.abbr), score: shownScore(row.status, row.awayScore) },
        home: { team: home, record: standing(tally, home.abbr), score: shownScore(row.status, row.homeScore) },
        markets: saved ? marketsFromSaved(saved) : null,
        ...(saved ? { lineFeed: odds ? ("odds" as const) : ("bdl" as const) } : {}),
      });
    }
    for (const game of built) {
      if (game.status !== "final" || typeof game.away.score !== "number" || typeof game.home.score !== "number") continue;
      if (game.away.score === game.home.score) continue;
      const awayWon = game.away.score > game.home.score;
      const away = standing(tally, game.away.team.abbr);
      const home = standing(tally, game.home.team.abbr);
      tally.set(game.away.team.abbr, awayWon ? { wins: away.wins + 1, losses: away.losses } : { wins: away.wins, losses: away.losses + 1 });
      tally.set(game.home.team.abbr, awayWon ? { wins: home.wins, losses: home.losses + 1 } : { wins: home.wins + 1, losses: home.losses });
    }
    games.push(...built);
  }
  return games;
}

/**
 * Nights that have games. The pages open on `today` when it has games,
 * otherwise the next night that does. Only a today that has games is live.
 * `today` is the Eastern calendar day. The caller reads the clock; this does not.
 */
export function realSlateDates(games: readonly Game[], today: string): SlateDate[] {
  const counts = new Map<string, number>();
  for (const game of games) counts.set(game.date, (counts.get(game.date) ?? 0) + 1);
  const dates = [...counts.keys()].sort();
  const current = dates.find((date) => date >= today) ?? dates.at(-1) ?? today;
  return dates.map((date) => ({
    date,
    isToday: date === current,
    live: date === today,
    gameCount: counts.get(date) ?? 0,
  }));
}

const cached = new Map<SeasonYear, Game[]>();

/** One saved season, built once. Records count only the games in that season. */
export function loadRealGames(season: SeasonYear = DEFAULT_SEASON): Game[] {
  const hit = cached.get(season);
  if (hit) return hit;
  const rows = (schedule as RealScheduleRow[]).filter((row) => (row.season ?? DEFAULT_SEASON) === season);
  const games = buildRealGames(rows, NBA_TEAMS, savedLines as SavedGameLine[], bdlLines as SavedGameLine[]);
  cached.set(season, games);
  return games;
}

/** The date the pages open on for an Eastern calendar day, inside one season. */
export function realSlateTonight(today: string, season: SeasonYear = DEFAULT_SEASON): string {
  return realSlateDates(loadRealGames(season), today).find((entry) => entry.isToday)?.date ?? today;
}
