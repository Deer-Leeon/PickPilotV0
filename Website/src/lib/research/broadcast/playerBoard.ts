import type { Grade, OppRanks, PlayerResearch, StatId } from "@/data/types";
import { gradeRank } from "@/lib/research/grades";
import { computeHitRate, isHit } from "@/lib/research/hitRate";
import { getStatValue } from "@/lib/research/stats";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";
import type { PropLogGame } from "./propLog";
import { opponentPropRank } from "./propLog";
import type { PropCategory, PropSort } from "./propQueue";

/** How many games the board's bars and hit rate look at. */
export const BOARD_SAMPLE = 10;

/** How many headshots the strip keeps. */
export const PERFORMER_COUNT = 5;

/** Faces, and the list directly under them. */
export const PERFORMER_FEATURED = 3;

/** How many more the side card lists under the featured names. */
export const PERFORMER_FOLLOWING = 6;

/** The side card keeps the featured names, then the next best. */
export const LEAGUE_PERFORMER_COUNT = PERFORMER_FEATURED + PERFORMER_FOLLOWING;

/** A performer needs this many played games. A shorter run stays in the list. */
export const PERFORMER_MIN_SAMPLE = 5;

/** The chips under the search. All uses the featured market. */
export const BOARD_STATS = ["PTS", "REB", "AST", "3PM", "RA"] as const satisfies readonly StatId[];

/** Every chip, in the order the board draws it. */
export const BOARD_CATS = ["ALL", ...BOARD_STATS] as const satisfies readonly PropCategory[];

/**
 * One game: its total against the tallest in the strip, from 0 to 1, then
 * whether it went strictly over the line. A push is not over. Null when the
 * night has no line for this stat. A pair, because a night holds thousands.
 */
export type BoardBar = readonly [share: number, hit: 0 | 1 | null];

/** The numbers one stat chip shows for a player. */
export interface BoardView {
  stat: StatId | null;
  line: number | null;
  /** The over price. Missing, and a stored 0, stay empty. */
  overPrice: number | null;
  grade: Grade | null;
  /** Hits in the last 10. Pushes are not in the count. Null when nothing qualifies. */
  hits: number | null;
  total: number | null;
  /** Null when no game qualifies. Never 0 for an empty sample. */
  rate: number | null;
  bars: BoardBar[];
  defenseRank: number | null;
}

/** One player. The fields are his featured market, or points when he has no posted line. */
export interface BoardRow extends BoardView {
  id: string;
  name: string;
  position: string;
  headshotKey: string | null;
  teamAbbr: string;
  /** "@ CHI" or "vs HOU". */
  matchup: string;
  gameId: string;
  out: boolean;
  /** A view for each stat chip, including a log when that market was not posted. */
  byStat: Partial<Record<StatId, BoardView>>;
}

/** A posted line the board can switch to. The page already holds these on the research. */
export interface BoardPosting {
  props: readonly { stat: StatId; line: number; overPrice: number; grade: Grade | null }[];
  ranks: OppRanks | null;
}

/** The lines and opponent ranks the board reads, one entry per player id. */
export function postedBoardProps(researchById: Readonly<Record<string, PlayerResearch>>): Map<string, BoardPosting> {
  const posted = new Map<string, BoardPosting>();
  for (const [id, item] of Object.entries(researchById)) {
    posted.set(id, {
      props: item.props.map((prop) => ({ stat: prop.stat, line: prop.line, overPrice: prop.over.price, grade: prop.grade })),
      ranks: item.upcoming.oppRanks,
    });
  }
  return posted;
}

interface PostedLine {
  line: number;
  overPrice: number;
  grade: Grade | null;
}

function linesFor(player: BroadcastPropPlayer, posting: BoardPosting | undefined): Map<StatId, PostedLine> {
  const lines = new Map<StatId, PostedLine>();
  for (const prop of posting?.props ?? []) lines.set(prop.stat, prop);
  if (player.prop && !lines.has(player.prop.stat)) {
    lines.set(player.prop.stat, { line: player.prop.line, overPrice: player.prop.overPrice, grade: player.prop.grade });
  }
  return lines;
}

function viewFor(log: readonly PropLogGame[], stat: StatId, posted: PostedLine | undefined, ranks: OppRanks | null, fallbackRank: number | null): BoardView {
  const line = posted?.line ?? null;
  const sample = log.slice(-BOARD_SAMPLE);
  const values = sample.map((game) => getStatValue(game, stat));
  const result = line === null ? null : computeHitRate(values, line);
  const peak = values.reduce((max, value) => Math.max(max, value), 0);
  return {
    stat: line === null && sample.length === 0 ? null : stat,
    line,
    overPrice: posted && posted.overPrice !== 0 ? posted.overPrice : null,
    grade: posted?.grade ?? null,
    hits: result && result.total > 0 ? result.hits : null,
    total: result && result.total > 0 ? result.total : null,
    rate: result?.rate ?? null,
    bars: values.map((value): BoardBar => [peak > 0 ? Math.round((value / peak) * 100) / 100 : 0, line === null ? null : isHit(value, line) ? 1 : 0]),
    defenseRank: ranks ? (opponentPropRank(stat, ranks)?.rank ?? null) : fallbackRank,
  };
}

/** One row per player, in the slate's order. Each stat chip has its own line, or the log when no line was posted. */
export function boardRows(games: readonly BroadcastPropGame[], posted?: ReadonlyMap<string, BoardPosting>): BoardRow[] {
  return games.flatMap((game) =>
    game.players.map((player) => {
      const posting = posted?.get(player.id);
      const lines = linesFor(player, posting);
      const ranks = posting?.ranks ?? null;
      const byStat: Partial<Record<StatId, BoardView>> = {};
      for (const stat of BOARD_STATS) {
        const same = player.prop?.stat === stat;
        byStat[stat] = viewFor(player.log, stat, lines.get(stat), ranks, same ? (player.oppRank?.rank ?? null) : null);
      }
      const featured = player.prop?.stat;
      const chosen =
        featured && byStat[featured]
          ? byStat[featured]
          : featured
            ? viewFor(player.log, featured, lines.get(featured), ranks, player.oppRank?.rank ?? null)
            : byStat.PTS!;
      return {
        id: player.id,
        name: player.name,
        position: player.position,
        headshotKey: player.headshotKey,
        teamAbbr: player.teamAbbr,
        matchup: `${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`,
        gameId: game.id,
        out: player.out,
        byStat,
        ...chosen,
      };
    }),
  );
}

function gradeOf(row: BoardRow): number {
  return row.grade ? gradeRank(row.grade) : 99;
}

function rateOf(row: BoardRow): number {
  return row.rate ?? -1;
}

/** That player's row on one chip. All keeps the featured market. */
export function rowForCategory(row: BoardRow, category: PropCategory): BoardRow {
  if (category === "ALL") return row;
  const view = row.byStat[category];
  return view ? { ...row, ...view } : row;
}

/** Every player the search leaves, each on the chosen stat, in the chosen order. */
export function visibleBoard(rows: readonly BoardRow[], query: string, category: PropCategory, sort: PropSort): BoardRow[] {
  const needle = query.trim().toLowerCase();
  const matched = rows.flatMap((row) => (needle && !row.name.toLowerCase().includes(needle) ? [] : [rowForCategory(row, category)]));
  if (sort === "slate") return matched;
  return [...matched].sort((a, b) => (sort === "grade" ? gradeOf(a) - gradeOf(b) : rateOf(b) - rateOf(a)));
}

/**
 * The overs with the best last-10 hit rate and at least five played games.
 * The list's sort does not change this order. A player with no line is not here.
 */
export function topPerformers(rows: readonly BoardRow[], count = PERFORMER_COUNT): BoardRow[] {
  return rows
    .filter((row) => row.rate !== null && row.bars.length >= PERFORMER_MIN_SAMPLE)
    .sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0) || (b.total ?? 0) - (a.total ?? 0) || a.name.localeCompare(b.name))
    .slice(0, count);
}

export interface LeaguePerformers {
  rows: BoardRow[];
  /** The date of the final each performer played, keyed by player id. */
  dates: Record<string, string>;
}

/**
 * The best last-10 hit rates among players who took the floor in these games.
 * The search, the stat chip and the list sort are not inputs. A player who
 * missed the game is left out, and the same player is kept once.
 */
export function leaguePerformers(games: readonly BroadcastPropGame[], dateByGame: ReadonlyMap<string, string>): LeaguePerformers {
  const ordered = [...games].sort((a, b) => (dateByGame.get(a.id) ?? "").localeCompare(dateByGame.get(b.id) ?? "") || a.id.localeCompare(b.id));
  const played = ordered.map((game) => {
    const date = dateByGame.get(game.id);
    return { ...game, players: game.players.filter((player) => date !== undefined && player.log.some((entry) => entry.date === date)) };
  });
  const byId = new Map<string, BoardRow>();
  for (const row of boardRows(played)) byId.set(row.id, row);
  const rows = topPerformers([...byId.values()], LEAGUE_PERFORMER_COUNT);
  const dates: Record<string, string> = {};
  for (const row of rows) {
    const date = dateByGame.get(row.gameId);
    if (date) dates[row.id] = date;
  }
  return { rows, dates };
}
