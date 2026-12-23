import type { Grade, StatId } from "@/data/types";
import { BOARD_STATS, type BoardBar, type BoardRow, type BoardView } from "./playerBoard";

/** Line, over price, grade, hits, total, opponent rank, then one number a game: its share of the tallest in hundredths, doubled, plus one for a hit. */
type PackedView = [line: number | null, overPrice: number | null, grade: Grade | null, hits: number | null, total: number | null, defenseRank: number | null, bars: number[]];

/**
 * A board row for the network. A night has hundreds of rows with six views
 * each, so the views are lists and not named fields.
 */
export interface PackedBoardRow extends Pick<BoardRow, "id" | "name" | "position" | "headshotKey" | "teamAbbr" | "matchup" | "gameId" | "out"> {
  /** One view for each stat chip, in the chips' order. */
  views: PackedView[];
  /** The market the row opens on. It carries its own view when no chip shows it. */
  featured: StatId | null;
  own?: PackedView;
}

function packView(view: BoardView): PackedView {
  return [view.line, view.overPrice, view.grade, view.hits, view.total, view.defenseRank, view.bars.map(([share, hit]) => Math.round(share * 100) * 2 + (hit ?? 0))];
}

function unpackView(stat: StatId, [line, overPrice, grade, hits, total, defenseRank, bars]: PackedView): BoardView {
  return {
    stat: line === null && bars.length === 0 ? null : stat,
    line,
    overPrice,
    grade,
    hits,
    total,
    rate: hits !== null && total ? hits / total : null,
    bars: bars.map((bar): BoardBar => [Math.floor(bar / 2) / 100, line === null ? null : bar % 2 === 1 ? 1 : 0]),
    defenseRank,
  };
}

export function packBoardRows(rows: readonly BoardRow[]): PackedBoardRow[] {
  return rows.map((row) => {
    const { id, name, position, headshotKey, teamAbbr, matchup, gameId, out } = row;
    const chip = BOARD_STATS.some((stat) => stat === row.stat);
    return {
      id, name, position, headshotKey, teamAbbr, matchup, gameId, out,
      views: BOARD_STATS.map((stat) => packView(row.byStat[stat]!)),
      featured: row.stat,
      ...(row.stat && !chip ? { own: packView(row) } : {}),
    };
  });
}

export function unpackBoardRows(rows: readonly PackedBoardRow[]): BoardRow[] {
  return rows.map(({ views, featured, own, ...player }) => {
    const byStat: BoardRow["byStat"] = {};
    BOARD_STATS.forEach((stat, index) => {
      const view = views[index];
      if (view) byStat[stat] = unpackView(stat, view);
    });
    const shown = own && featured ? unpackView(featured, own) : byStat[featured ?? "PTS"]!;
    return { ...player, byStat, ...shown };
  });
}
