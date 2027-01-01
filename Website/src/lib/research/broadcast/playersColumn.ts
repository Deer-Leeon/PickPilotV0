import type { Game, StatId } from "@/data/types";
import { formatMatchup, formatWeekday } from "@/lib/format";
import { chartStat } from "../chartMarket";
import { STAT_IDS as MENU_STATS } from "../stats";
import { PLAYERS_ALL_GAMES, PLAYERS_DEFAULT_STAT, PLAYERS_ONLY } from "@/lib/routes";
import { nightGames, type MockupNightGame } from "../studio/mockupNight";
import { nightGameChipDetail, nightGameDetail, nightGameName, nightGameScore } from "../studio/nightGameLabel";
import type { BroadcastPlayerQuery } from "./broadcastProps";
import type { BoardRow, BoardStat } from "./playerBoard";


/** One game in the Players column. */
export interface ColumnGame {
  game: MockupNightGame;
  /** "NYK @ BOS" */
  label: string;
  /** "Knicks @ Celtics" */
  title: string;
  /** The top line between the clubs: the weekday, Live, Final or Postponed. */
  top: string;
  /** The line under it: the tip, or the score. Null when there is none to show. */
  bottom: string | null;
  /** What stands between the clubs of the open game's header: "@" or "vs". */
  joiner: string;
  /** The open game's header after the clubs: "Tue 7:00 PM", "Final 101–99". A live game has only its score, beside the Live mark. */
  header: string;
  /** Both lines as one, for a menu row. */
  detail: string;
  /** What a screen reader says for the tile. */
  name: string;
  hasPlayers: boolean;
}

const STATUS_WORD = { live: "Live", final: "Final", postponed: "Postponed" } as const;

/** A game and who is listed in it. */
type Listed = { id: string; players: readonly { id: string }[] };

function openable(board: readonly Listed[]): Set<string> {
  return new Set(board.filter((game) => game.players.length > 0).map((game) => game.id));
}

/** Every game on the night, earliest tip first. A game with no roster is listed and cannot be opened. */
export function columnGames(date: string, games: readonly Game[], board: readonly Listed[]): ColumnGame[] {
  const open = openable(board);
  return nightGames(date, games).map((game) => {
    const detail = nightGameDetail(game);
    const hasPlayers = open.has(game.id);
    const scheduled = game.status === "scheduled";
    const top = game.status === "scheduled" ? formatWeekday(game.date) : STATUS_WORD[game.status];
    const bottom = scheduled ? nightGameChipDetail(game) : nightGameScore(game);
    return {
      game,
      label: formatMatchup(game),
      title: `${game.away.team.nickname} @ ${game.home.team.nickname}`,
      top,
      bottom,
      joiner: game.neutral === true ? "vs" : "@",
      header: game.status === "live" ? (bottom ?? "") : [top, bottom].filter(Boolean).join(" "),
      detail,
      name: hasPlayers ? `Players in ${nightGameName(game)}, ${detail}` : `${nightGameName(game)}, ${detail}, no players yet`,
      hasPlayers,
    };
  });
}

/** The game of the player the address names. Null when it names none, or one who is not on the night. */
export function playerGameId(board: readonly Listed[], playerId: string | null | undefined): string | null {
  if (!playerId) return null;
  return board.find((game) => game.players.some((player) => player.id === playerId))?.id ?? null;
}

/**
 * The expanded game, or null when all are collapsed. A named game that can
 * be opened wins. Otherwise an open player expands his own game.
 */
export function columnView(query: BroadcastPlayerQuery, board: readonly Listed[]): string | null {
  if (query.game && openable(board).has(query.game)) return query.game;
  const own = playerGameId(board, query.player);
  return own && query.game !== PLAYERS_ALL_GAMES ? own : null;
}

/** The address change that expands `next`, or collapses every game for null. Defaults stay out. */
export function columnPatch(next: string | null, ownGameId: string | null): { game: string | null } {
  if (ownGameId === null) return { game: next };
  if (next === null) return { game: PLAYERS_ALL_GAMES };
  return { game: next === ownGameId ? null : next };
}

export interface ColumnView {
  /** The expanded game. Null when every game is collapsed. */
  gameId: string | null;
  /** Whether the list holds only that game. */
  only: boolean;
}

export type ColumnPatch = { game: string | null; only: typeof PLAYERS_ONLY | null };

/** The expanded game and whether the list is narrowed to it. */
export function columnState(query: BroadcastPlayerQuery & { only?: string | null }, board: readonly Listed[]): ColumnView {
  const gameId = columnView(query, board);
  return { gameId, only: gameId !== null && query.only === PLAYERS_ONLY };
}

/** The games the list draws. */
export function listedGames<T extends Pick<ColumnGame, "game">>(games: readonly T[], view: ColumnView): readonly T[] {
  return view.only ? games.filter((tile) => tile.game.id === view.gameId) : games;
}

/** Expands a game in the full list, or collapses them all. */
export function expandPatch(next: string | null, ownGameId: string | null): ColumnPatch {
  return { ...columnPatch(next, ownGameId), only: null };
}

/** A press on a tile: opens that game, or closes it when it is the open one. */
export function togglePatch(gameId: string, view: ColumnView, ownGameId: string | null): ColumnPatch {
  return expandPatch(gameId === view.gameId ? null : gameId, ownGameId);
}

/** A choice in the games menu. One game narrows the list to it; null brings the rest back around the open game. */
export function narrowPatch(gameId: string | null, view: ColumnView, ownGameId: string | null): ColumnPatch {
  return gameId === null ? expandPatch(view.gameId, ownGameId) : { ...columnPatch(gameId, ownGameId), only: PLAYERS_ONLY };
}

/** Opening a player expands his game. A narrowed list stays narrowed while he plays in that game. */
export function followPatch(gameId: string | null, view: ColumnView): ColumnPatch {
  return { game: null, only: view.only && gameId === view.gameId ? PLAYERS_ONLY : null };
}

/** The stats the menu offers, in its order: those the loaded rows carry. */
export function columnStats(rows: readonly Pick<BoardRow, "byStat">[]): BoardStat[] {
  const offered = MENU_STATS.filter((stat) => rows.some((row) => row.byStat[stat] !== undefined));
  return offered.length > 0 ? offered : [PLAYERS_DEFAULT_STAT];
}

/**
 * The stat every row shows. Beside an open player it follows the chart.
 * `chart` is the market his chart starts on when the address names none.
 * On the board, one ticked stat is the column's too.
 */
export function columnStat(query: { cat?: string | null; stat?: string | null; cats?: string | null }, offered: readonly BoardStat[], playerOpen: boolean, chart?: StatId | null): BoardStat {
  if (playerOpen) return chartStat(query, offered, chart && offered.includes(chart) ? chart : null);
  const named = offered.find((stat) => stat === query.cat);
  if (named) return named;
  const ticked = (query.cats ?? "").split(",").flatMap((stat) => offered.filter((entry) => entry === stat));
  return ticked.length === 1 ? ticked[0]! : PLAYERS_DEFAULT_STAT;
}

/**
 * The address change that puts the column on `stat`. `chart` is the market
 * the open player's chart starts on, or undefined when no player is open.
 */
export function statPatch(stat: StatId, offered: readonly BoardStat[], chart?: StatId | null): { cat?: string | null; stat?: StatId | null; line?: null } {
  const patch: { cat?: string | null; stat?: StatId | null; line?: null } = {};
  // A market the menu lacks changes the chart alone.
  if (offered.some((entry) => entry === stat)) patch.cat = stat === PLAYERS_DEFAULT_STAT ? null : stat;
  if (chart !== undefined) {
    patch.stat = stat === (chart ?? PLAYERS_DEFAULT_STAT) ? null : stat;
    patch.line = null;
  }
  return patch;
}

/** The address change that opens a game or a player on another night. */
export function otherNightPatch(
  target: { date: string; gameId: string; playerId: string | null },
  today: string,
  stat: StatId,
  offered: readonly BoardStat[],
  query: string | null = null,
) {
  const { date, gameId, playerId } = target;
  return {
    date: date === today ? null : date,
    player: playerId,
    game: playerId ? null : gameId,
    only: null,
    q: query || null,
    stat: null,
    line: null,
    ...statPatch(stat, offered, playerId ? null : undefined),
  };
}

/** Room for a few players under an expanded game's header. */
const ROOM_UNDER_TILE = 240;

/**
 * Where to scroll a list so the expanded game, and the open player's row in
 * it, can be seen. Positions are measured from the top of the list's content.
 * Null leaves the list where it is.
 */
export function revealTop({
  scroll,
  height,
  game,
  tile,
  row,
}: {
  scroll: number;
  height: number;
  /** The top of the game. */
  game: number;
  /** The height of the tile that sticks over the rows. */
  tile: number;
  row: { top: number; bottom: number } | null;
}): number | null {
  const bottom = scroll + height;
  if (!row) {
    // Room for a few players under the tile.
    const room = Math.min(height, tile + ROOM_UNDER_TILE);
    return game < scroll || game + room > bottom ? game : null;
  }
  if (row.top >= scroll + tile && row.bottom <= bottom) return null;
  return row.bottom - game <= height ? game : Math.max(game, row.top - tile - (height - tile - (row.bottom - row.top)) / 3);
}
