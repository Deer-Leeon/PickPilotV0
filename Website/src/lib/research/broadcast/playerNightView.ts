import type { Game, NightMatchup, PlayerResearch } from "@/data/types";
import { gameMarks, type InjuryMark } from "../injuryMark";
import { unpackBoardRows, type PackedBoardRow } from "./boardRowPack";
import { broadcastPropBoard } from "./broadcastProps";
import { boardRows, postedBoardProps, type BoardRow } from "./playerBoard";
import { comparedPlayer } from "./propQueue";

/** The Players first paint: the night's board, and research for the player in front. */
export interface PlayerNightView {
  games: Game[];
  matchups: NightMatchup[];
  rows: BoardRow[];
  research: PlayerResearch[];
}

/**
 * Board rows from every roster log, then only the named player's research.
 * The compare partner stays when the court draws him. No named player means
 * the research list is empty.
 */
export function playerNightView(
  games: Game[],
  matchups: NightMatchup[],
  research: readonly PlayerResearch[],
  playerId: string | null,
): PlayerNightView {
  const researchById = new Map(research.map((item) => [item.player.id, item]));
  const board = broadcastPropBoard(games, matchups, researchById);
  const rows = boardRows(board, postedBoardProps(Object.fromEntries(researchById)));
  const keep = new Set<string>();
  if (playerId) {
    const selected = board.flatMap((game) => game.players).find((player) => player.id === playerId) ?? null;
    if (selected) {
      keep.add(selected.id);
      const partner = comparedPlayer(selected, board);
      if (partner) keep.add(partner.id);
    }
  }
  return {
    games,
    matchups,
    rows,
    research: research.filter((item) => keep.has(item.player.id)),
  };
}

/** A packed night's rows, each with the injury mark its game's report gives him. */
export function readNightRows({ games, matchups, rows }: { games: readonly Game[]; matchups: readonly NightMatchup[]; rows: readonly PackedBoardRow[] }): BoardRow[] {
  const unpacked = unpackBoardRows(rows);
  const marks = new Map<string, Map<string, InjuryMark>>();
  for (const game of games) {
    if (game.status !== "scheduled") continue;
    const rosters = matchups.find((entry) => entry.rosters.gameId === game.id)?.rosters;
    const found = rosters && gameMarks(game, rosters);
    if (found?.size) marks.set(game.id, found);
  }
  if (marks.size === 0) return unpacked;
  return unpacked.map((row) => {
    const injury = marks.get(row.gameId)?.get(row.id);
    return injury ? { ...row, injury } : row;
  });
}
