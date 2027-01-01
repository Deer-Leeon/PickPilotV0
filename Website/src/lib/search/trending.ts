import type { StatId } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { average, takeSample } from "@/lib/research/sample";
import { samplePhrase } from "@/lib/research/standOuts/wording";
import { statNoun } from "@/lib/research/stats";
import type { SearchPlayer } from "./catalog";
import type { SearchAppearances } from "./searchTarget";

/** How many trending rows the box shows, with or without Recent above them. */
export const TREND_SHOW = 10;

/**
 * How many a night keeps. Recent can repeat a few of them, and the box still
 * has ten left to show.
 */
export const TREND_LIMIT = 15;

/** A rotation player. A shorter night is left out: a spike in a few minutes is not a trend. */
const MIN_MINUTES = 20;

/** One game is two clubs. Five each fills the ten rows; a busier night still leads with the biggest moves. */
const PER_TEAM = 5;

const STATS = ["PTS", "REB", "AST"] as const satisfies readonly StatId[];

/** One played game. A night he missed is left out before it reaches here. */
export interface TrendGame {
  date: string;
  min: number;
  pts: number;
  reb: number;
  ast: number;
}

/** A player the rank can read. Games are this season only. */
export interface TrendPlayer {
  id: string;
  teamId: string;
  abbr: string;
  games: readonly TrendGame[];
}

/** One row: who, and the averages that put him here. */
export interface TrendPick {
  id: string;
  detail: string;
}

/** The trending rows for one night. */
export interface SearchTrendNight {
  date: string;
  players: readonly TrendPick[];
}

/** What the search box loads when it is opened. */
export interface SearchIndex {
  players: SearchPlayer[];
  trends: SearchTrendNight[];
  /** The Players nights each player is listed on. Missing from files an older publisher wrote, and for college. */
  appearances?: SearchAppearances;
}

interface Ranked extends TrendPick {
  teamId: string;
  swing: number;
  minutes: number;
}

function statValue(game: TrendGame, stat: StatId): number {
  if (stat === "PTS") return game.pts;
  if (stat === "REB") return game.reb;
  return game.ast;
}

/** Last five against the season, when the log is long enough to compare. A small move still counts. */
function formOf(values: readonly number[]): { recent: number; season: number; swing: number } | null {
  if (values.length <= 5) return null;
  const recent = average(takeSample(values, "l5"));
  const season = average(values);
  if (recent === null || season === null) return null;
  return { recent, season, swing: Math.abs(recent - season) };
}

/**
 * Players on this night's clubs, biggest last-five move first. A club keeps
 * five, so one game can fill the list and a busier night does not become one
 * roster. The night's own games are not in the sample.
 */
export function pickTrending(players: readonly TrendPlayer[], teamIds: ReadonlySet<string>, beforeDate: string, limit = TREND_LIMIT): TrendPick[] {
  const ranked: Ranked[] = [];
  for (const player of players) {
    if (!teamIds.has(player.teamId)) continue;
    const prior = player.games.filter((game) => game.date < beforeDate).sort((a, b) => a.date.localeCompare(b.date));
    const minutes = average(prior.map((game) => game.min));
    if (minutes === null || minutes < MIN_MINUTES) continue;
    let best: { stat: StatId; recent: number; season: number; swing: number } | null = null;
    for (const stat of STATS) {
      const form = formOf(prior.map((game) => statValue(game, stat)));
      if (!form) continue;
      if (best && form.swing <= best.swing) continue;
      best = { stat, recent: form.recent, season: form.season, swing: form.swing };
    }
    if (!best) continue;
    ranked.push({
      id: player.id,
      teamId: player.teamId,
      swing: best.swing,
      minutes,
      detail: `${player.abbr} · ${formatAverage(best.recent)} ${statNoun(best.stat)} ${samplePhrase("l5")} · ${formatAverage(best.season)} ${samplePhrase("season")}`,
    });
  }
  ranked.sort((a, b) => b.swing - a.swing || b.minutes - a.minutes || a.id.localeCompare(b.id));
  const picks: TrendPick[] = [];
  const counts = new Map<string, number>();
  for (const row of ranked) {
    const count = counts.get(row.teamId) ?? 0;
    if (count >= PER_TEAM) continue;
    counts.set(row.teamId, count + 1);
    picks.push({ id: row.id, detail: row.detail });
    if (picks.length === limit) break;
  }
  return picks;
}
