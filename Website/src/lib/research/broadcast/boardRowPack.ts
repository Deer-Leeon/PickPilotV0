import type { BookId, Grade, PlayerProp, StatId } from "@/data/types";
import { isOut } from "@/lib/research/injuryMark";
import { defenseRank } from "@/lib/research/statDefense";
import { BOARD_STATS, EXTRA_BOARD_STATS, extraView, type BoardBar, type BoardRow, type BoardView } from "./playerBoard";


/** A posted line of a stat whose view is worked out when read. */
type PackedLine = [stat: StatId, line: number, overPrice: number | null, underPrice: number | null, book: BookId | null, milestone?: 1];
/** Line, over price, grade, hits, total, opponent rank, then one number a game: its share of the tallest in hundredths, doubled, plus one for a hit. Then the under price and the book. An older view stops before either. */
type PackedView = [line: number | null, overPrice: number | null, grade: Grade | null, hits: number | null, total: number | null, defenseRank: number | null, bars: number[], underPrice?: number | null, book?: BookId | null];

/**
 * A board row for the network. A night has hundreds of rows with nine views
 * each, so the views are lists and not named fields.
 */
export interface PackedBoardRow extends Pick<BoardRow, "id" | "name" | "position" | "headshotKey" | "teamAbbr" | "matchup" | "gameId" | "log" | "more" | "def"> {
  /** For site builds from before the injury mark. Nothing here reads it. */
  out?: boolean;
  /** One view for each board stat, in `BOARD_STATS` order. An older row stops early. */
  views: PackedView[];
  /** The market the row opens on. It carries its own view when that is not among the first five. */
  featured: StatId | null;
  own?: PackedView;
  lines?: PackedLine[];
}

function packView(view: BoardView): PackedView {
  const packed: PackedView = [view.line, view.overPrice, view.grade, view.hits, view.total, view.defenseRank, view.bars.map(([share, hit]) => Math.round(share * 100) * 2 + (hit ?? 0))];
  if (view.book !== undefined) {
    packed[7] = view.underPrice ?? null;
    packed[8] = view.book;
  } else if (view.underPrice !== undefined) packed.push(view.underPrice);
  return packed;
}

function unpackView(stat: StatId, [line, overPrice, grade, hits, total, defenseRank, bars, underPrice, book]: PackedView): BoardView {
  return {
    stat: line === null && bars.length === 0 ? null : stat,
    line,
    overPrice,
    ...(underPrice === undefined ? {} : { underPrice }),
    ...(book === undefined ? {} : { book }),
    grade,
    hits,
    total,
    rate: hits !== null && total ? hits / total : null,
    bars: bars.map((bar): BoardBar => [Math.floor(bar / 2) / 100, line === null ? null : bar % 2 === 1 ? 1 : 0]),
    defenseRank,
  };
}

/** A site deployed before the combo stats reads only these, so a later stat keeps its own view. */
const FIRST_STATS: readonly StatId[] = BOARD_STATS.slice(0, 5);

export function packBoardRows(rows: readonly BoardRow[]): PackedBoardRow[] {
  return rows.map((row) => {
    const { id, name, position, headshotKey, teamAbbr, matchup, gameId, log, more, def } = row;
    const lines = more === undefined ? [] : EXTRA_BOARD_STATS.flatMap((stat): PackedLine[] => {
      const view = row.byStat[stat];
      if (!view || view.line === null) return [];
      const line: PackedLine = [stat, view.line, view.overPrice, view.underPrice ?? null, view.book ?? null];
      if (view.milestone) line.push(1);
      return [line];
    });
    const chip = row.stat !== null && FIRST_STATS.includes(row.stat);
    return {
      id, name, position, headshotKey, teamAbbr, matchup, gameId, out: isOut(row.injury),
      views: BOARD_STATS.map((stat) => packView(row.byStat[stat]!)),
      featured: row.stat,
      ...(row.stat && !chip ? { own: packView(row) } : {}),
      ...(log ? { log } : {}),
      ...(more !== undefined ? { more } : {}),
      ...(def ? { def } : {}),
      ...(lines.length > 0 ? { lines } : {}),
    };
  });
}

export function unpackBoardRows(rows: readonly PackedBoardRow[]): BoardRow[] {
  return rows.map(({ views, featured, own, lines, out, ...player }) => {
    void out;
    const byStat: BoardRow["byStat"] = {};
    BOARD_STATS.forEach((stat, index) => {
      const view = views[index];
      if (view) byStat[stat] = unpackView(stat, view);
    });
    if (player.log && player.more !== undefined) {
      for (const stat of EXTRA_BOARD_STATS) {
        const posted = lines?.find(([id]) => id === stat);
        const line = posted && { line: posted[1], overPrice: posted[2], underPrice: posted[3], book: posted[4], ...(posted[5] ? { milestone: true as const } : {}) };
        byStat[stat] = extraView(player.log, player.more, stat, line, defenseRank(player.def, stat) ?? null);
      }
    }
    const shown = own && featured ? unpackView(featured, own) : byStat[featured ?? "PTS"]!;
    return { ...player, byStat, ...shown };
  });
}

/** A posted prop an older row can take its under price and book from. */
export type PricedProp = Pick<PlayerProp, "stat" | "line" | "over" | "under">;

const lacksUnder = (view: PackedView) => view[0] !== null && view[7] === undefined;

/** Whether a row packed before under prices were carried has a line without one. */
export function lacksUnderPrice(row: PackedBoardRow): boolean {
  return row.views.some(lacksUnder) || (row.own !== undefined && lacksUnder(row.own));
}

/** The row with the under prices it lacks, and their books. Only a prop on the same line and over price fills one. */
export function fillUnderPrices(row: PackedBoardRow, props: readonly PricedProp[]): PackedBoardRow {
  if (!lacksUnderPrice(row)) return row;
  const fill = (view: PackedView, stat: StatId | null | undefined): PackedView => {
    if (!lacksUnder(view)) return view;
    const prop = props.find((entry) => entry.stat === stat && entry.line === view[0] && (entry.over.price || null) === view[1]);
    if (!prop) return view;
    const filled: PackedView = [...view];
    filled[7] = prop.under?.price || null;
    filled[8] = prop.over.book;
    return filled;
  };
  return { ...row, views: row.views.map((view, index) => fill(view, BOARD_STATS[index])), ...(row.own ? { own: fill(row.own, row.featured) } : {}) };
}
