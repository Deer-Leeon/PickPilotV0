import type { Game, SlateDate, Team } from "@/data/types";
import { withRecordsBefore } from "@/lib/research/recordsBeforeTip";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import { slateDatesFor } from "@/lib/shellSeason";
import { savedNba, savedNbaRevision } from "../../savedNba";
import { marketsFromSaved, type SavedGameLine } from "./realLines";
import { NBA_TEAMS } from "./teams";

/** One game in the saved BallDontLie schedule. Scores are null unless the game is final. */
export interface RealScheduleRow {
  date: string;
  startsAt: string;
  status: "final" | "live" | "scheduled" | "postponed";
  away: string;
  home: string;
  awayScore: number | null;
  homeScore: number | null;
  /** Absent on the original 2026-27 rows. 2025-26 rows carry 2025. */
  season?: number;
  /** True for a playoff game. Absent until the schedule save carries the flag. */
  postseason?: boolean;
  /** Live period, saved while the game is in progress. */
  period?: number;
  /** Live clock, saved while the game is in progress. */
  clock?: string;
  /** Live status text, such as "4th Qtr" or "Halftime". */
  gameStatus?: string;
  /** When that live clock was read, as an ISO time. */
  clockAt?: string;
}

/** The saved live clock, when the row has a period, a clock and the time it was read. */
function liveClockOf(row: RealScheduleRow): Pick<Game, "liveClock"> {
  if (row.status !== "live" || !row.clock || !row.period || !row.clockAt) return {};
  const sampledAt = Date.parse(row.clockAt);
  if (!Number.isFinite(sampledAt)) return {};
  return { liveClock: { period: row.period, clock: row.clock, status: row.gameStatus ?? "", sampledAt } };
}

/** A scheduled or postponed row keeps no score, including a vendor's 0–0. A final or live 0 stays. */
export function shownScore(status: RealScheduleRow["status"], score: number | null): number | null {
  if ((status !== "final" && status !== "live") || typeof score !== "number" || Number.isNaN(score)) return null;
  return score;
}

/** Replaced by `withRecordsBefore` with the earlier finals. */
const NO_GAMES = { wins: 0, losses: 0 } as const;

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
  return withRecordsBefore(
    sorted.flatMap((row): Game[] => {
      const away = byAbbr.get(row.away);
      const home = byAbbr.get(row.home);
      if (!away || !home) return [];
      const id = `${away.id}-${home.id}`;
      const odds = lines.find((line) => line.date === row.date && line.id === id);
      const opening = fallback.find((line) => line.date === row.date && line.id === id);
      const saved = odds ?? opening;
      return [
        {
          id,
          leagueId: "nba",
          date: row.date,
          startsAt: row.startsAt,
          status: row.status,
          network: "",
          venue: home.venue ?? { name: home.city, city: home.city },
          away: { team: away, record: NO_GAMES, score: shownScore(row.status, row.awayScore) },
          home: { team: home, record: NO_GAMES, score: shownScore(row.status, row.homeScore) },
          markets: saved ? marketsFromSaved(saved) : null,
          openMarkets: opening ? marketsFromSaved(opening) : null,
          ...(saved ? { lineFeed: odds ? ("odds" as const) : ("bdl" as const) } : {}),
          ...(opening?.live ? { lineLive: true as const } : {}),
          ...liveClockOf(row),
        },
      ];
    }),
  );
}

/**
 * Nights that have games. The pages open on `today` when it has games,
 * otherwise the next night that does. Only a today that has games is live.
 * `today` is the Eastern calendar day. The caller reads the clock; this does not.
 */
export function realSlateDates(games: readonly Game[], today: string): SlateDate[] {
  const counts = new Map<string, number>();
  for (const game of games) counts.set(game.date, (counts.get(game.date) ?? 0) + 1);
  return slateDatesFor([...counts].map(([date, gameCount]) => ({ date, gameCount })), today);
}

const cached = new Map<SeasonYear, Game[]>();
let cachedRevision = -1;

/** One saved season, built once per data revision. Records count only the games in that season. */
export function loadRealGames(season: SeasonYear = DEFAULT_SEASON): Game[] {
  const revision = savedNbaRevision();
  if (cachedRevision !== revision) {
    cached.clear();
    cachedRevision = revision;
  }
  const hit = cached.get(season);
  if (hit) return hit;
  const saved = savedNba();
  const rows = saved.schedule.filter((row) => (row.season ?? DEFAULT_SEASON) === season);
  const games = buildRealGames(rows, NBA_TEAMS, saved.lines, saved.bdlLines);
  cached.set(season, games);
  return games;
}

/** The date the pages open on for an Eastern calendar day, inside one season. */
export function realSlateTonight(today: string, season: SeasonYear = DEFAULT_SEASON): string {
  return realSlateDates(loadRealGames(season), today).find((entry) => entry.isToday)?.date ?? today;
}
