import type { BookId, Grade, OppRanks, PlayerResearch, StatId } from "@/data/types";
import { isOut, type InjuryMark } from "@/lib/research/injuryMark";
import { isCoreStat, STAT_IDS, statValues } from "@/lib/research/stats";
import { boardFigures, boardValues, hasExtraStats, packBoardLog, packExtraLog } from "./boardSample";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";
import type { PropLogGame } from "./propLog";
import { opponentPropRank } from "./propLog";

/** How many games the stored bars and hit rate look at. */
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

/** The stats each row carries a view for. Packed rows follow this order, so a new stat goes at the end. */
export const BOARD_STATS = ["PTS", "REB", "AST", "3PM", "RA", "PA", "PR", "PRA"] as const satisfies readonly StatId[];
/** The stats whose views are worked out from the log when a row is read. */
export const EXTRA_BOARD_STATS: readonly StatId[] = STAT_IDS.filter((stat) => !isCoreStat(stat));
export type BoardStat = StatId;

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
  /** The under price, empty on the same terms. Absent when the file was packed before it was carried. */
  underPrice?: number | null;
  /** The sportsbook the line and both prices come from. Null without a line. Absent when the file was packed before it was carried. */
  book?: BookId | null;
  /** A milestone, stored half a point under the number to reach. */
  milestone?: true;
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
  /** His mark from the injury report. Worked out when a night is read, and never packed. */
  injury?: InjuryMark;
  /** A view for each stat chip, including a log when that market was not posted. */
  byStat: Partial<Record<StatId, BoardView>>;
  /** This season's played games, oldest first, one packed number each. Absent in older files and on league performers. */
  log?: number[];
  /** The same games' other counts. Absent in older files. */
  more?: string;
  /** The opponent's packed rank against each of those stats. */
  def?: string;
}

/** A posted line the board can switch to. The page already holds these on the research. */
export interface BoardPosting {
  props: readonly ({ stat: StatId } & PostedLine)[];
  ranks: OppRanks | null;
  def?: string;
}

/** The lines and opponent ranks the board reads, one entry per player id. */
export function postedBoardProps(researchById: Readonly<Record<string, PlayerResearch>>): Map<string, BoardPosting> {
  const posted = new Map<string, BoardPosting>();
  for (const [id, item] of Object.entries(researchById)) {
    posted.set(id, {
      props: item.props.map((prop) => ({ stat: prop.stat, line: prop.line, overPrice: prop.over.price, underPrice: prop.under?.price ?? 0, book: prop.over.book, grade: prop.grade, ...(prop.milestone ? { milestone: true as const } : {}) })),
      ...(item.upcoming.def ? { def: item.upcoming.def } : {}),
      ranks: item.upcoming.oppRanks,
    });
  }
  return posted;
}

interface PostedLine {
  line: number;
  overPrice: number;
  underPrice: number;
  book?: BookId;
  milestone?: true;
  grade: Grade | null;
}

function linesFor(player: BroadcastPropPlayer, posting: BoardPosting | undefined): Map<StatId, PostedLine> {
  const lines = new Map<StatId, PostedLine>();
  for (const prop of posting?.props ?? []) lines.set(prop.stat, prop);
  if (player.prop && !lines.has(player.prop.stat)) {
    lines.set(player.prop.stat, { line: player.prop.line, overPrice: player.prop.overPrice, underPrice: player.prop.underPrice, book: player.prop.overBook, grade: player.prop.grade });
  }
  return lines;
}

const postedPrice = (price: number | undefined) => (price ? price : null);

function viewFor(log: readonly PropLogGame[], stat: StatId, posted: PostedLine | undefined, defenseRank: number | null): BoardView {
  const line = posted?.line ?? null;
  const values = statValues(log, stat).slice(-BOARD_SAMPLE);
  return {
    stat: line === null && values.length === 0 ? null : stat,
    line,
    overPrice: postedPrice(posted?.overPrice),
    underPrice: postedPrice(posted?.underPrice),
    book: posted?.book ?? null,
    ...(posted?.milestone ? { milestone: true as const } : {}),
    grade: posted?.grade ?? null,
    ...boardFigures(values, line, stat),
    defenseRank,
  };
}

export type ExtraLine = Pick<BoardView, "line" | "overPrice" | "underPrice" | "book" | "milestone">;

/** The view of a stat that is not stored, from the packed logs. */
export function extraView(log: readonly number[], more: string, stat: StatId, posted: ExtraLine | undefined, defenseRank: number | null): BoardView {
  const line = posted?.line ?? null;
  const values = boardValues(log, more, stat, BOARD_SAMPLE);
  return {
    stat: line === null && values.length === 0 ? null : stat,
    line,
    overPrice: posted?.overPrice || null,
    underPrice: posted?.underPrice || null,
    book: posted?.book ?? null,
    ...(posted?.milestone ? { milestone: true as const } : {}),
    grade: null,
    ...boardFigures(values, line, stat),
    defenseRank,
  };
}

/** One row per player, in the slate's order. Each stat chip has its own line, or the log when no line was posted. */
export function boardRows(games: readonly BroadcastPropGame[], posted?: ReadonlyMap<string, BoardPosting>, { withLog = true }: { withLog?: boolean } = {}): BoardRow[] {
  const extended = withLog && games.some((game) => game.players.some((player) => hasExtraStats(player.log)));
  return games.flatMap((game) =>
    game.players.map((player) => {
      const posting = posted?.get(player.id);
      const lines = linesFor(player, posting);
      const ranks = posting?.ranks ?? null;
      const byStat: Partial<Record<StatId, BoardView>> = {};
      const def = posting?.def;
      const rankOf = (stat: StatId) => (ranks ? (opponentPropRank(stat, ranks, def)?.rank ?? null) : player.prop?.stat === stat ? (player.oppRank?.rank ?? null) : null);
      for (const stat of BOARD_STATS) byStat[stat] = viewFor(player.log, stat, lines.get(stat), rankOf(stat));
      const log = withLog ? packBoardLog(player.log) : undefined;
      const more = extended ? packExtraLog(player.log) : undefined;
      if (log && more !== undefined) for (const stat of EXTRA_BOARD_STATS) byStat[stat] = extraView(log, more, stat, lines.get(stat), rankOf(stat));
      const featured = player.prop?.stat;
      const chosen =
        featured && byStat[featured]
          ? byStat[featured]
          : featured
            ? viewFor(player.log, featured, lines.get(featured), rankOf(featured))
            : byStat.PTS!;
      return {
        id: player.id,
        name: player.name,
        position: player.position,
        headshotKey: player.headshotKey,
        teamAbbr: player.teamAbbr,
        matchup: `${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`,
        gameId: game.id,
        ...(player.injury ? { injury: player.injury } : {}),
        byStat,
        ...(log ? { log } : {}),
        ...(more !== undefined ? { more } : {}),
        ...(more !== undefined && def ? { def } : {}),
        ...chosen,
      };
    }),
  );
}

/** That player's row on one stat. A stat the row does not carry keeps his featured market. */
export function rowForStat(row: BoardRow, stat: StatId): BoardRow {
  const view = row.byStat[stat];
  if (!view) return row;
  // A partly filled older row must not lend its book to another stat.
  return row.book && !view.book ? { ...row, ...view, book: null } : { ...row, ...view };
}

/**
 * The overs with the best last-10 hit rate and at least five played games.
 * The list's sort does not change this order. A player with no line, or ruled out, is not here.
 */
export function topPerformers<T extends BoardRow>(rows: readonly T[], count = PERFORMER_COUNT): T[] {
  return rows
    .filter((row) => !isOut(row.injury) && row.rate !== null && row.bars.length >= PERFORMER_MIN_SAMPLE)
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
  for (const row of boardRows(played, undefined, { withLog: false })) byId.set(row.id, row);
  const rows = topPerformers([...byId.values()], LEAGUE_PERFORMER_COUNT);
  const dates: Record<string, string> = {};
  for (const row of rows) {
    const date = dateByGame.get(row.gameId);
    if (date) dates[row.id] = date;
  }
  return { rows, dates };
}
