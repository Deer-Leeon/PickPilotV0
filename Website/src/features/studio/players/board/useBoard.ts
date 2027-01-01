"use client";

import { useMemo, useRef } from "react";
import type { PropsParams } from "@/components/research/players/propsParams";
import type { PropSelection } from "@/components/research/players/usePropSelection";
import {
  allBoardStats,
  boardOffer,
  chartSamplePatch,
  DEFAULT_BOARD_FILTERS,
  gamesLabel,
  isDefaultBoard,
  nextBoardSort,
  onlyBoardStat,
  readBoardFilters,
  readBoardSearch,
  statsLabel,
  toggleBoardGame,
  toggleBoardStat,
  writeBoardFilters,
  writeBoardSort,
  type BoardFilters,
  type BoardSort,
  type BoardSortKey,
} from "@/lib/research/broadcast/boardFilters";
import { boardCount, boardPerformers, boardProps, type BoardProp } from "@/lib/research/broadcast/boardProps";
import type { BoardSample } from "@/lib/research/broadcast/boardSample";
import type { BoardRow, BoardStat } from "@/lib/research/broadcast/playerBoard";
import type { ColumnGame } from "@/lib/research/broadcast/playersColumn";
import { boardExamples, boardGamePatch, searchBoard } from "@/lib/search/boardSearch";
import type { QueryChip } from "@/lib/search/parseQuery";
import type { SlateHit } from "@/lib/search/slateSearch";
import { usePlayersSearch, type SearchSource } from "../search/usePlayersSearch";
import type { BoardPlace } from "./useBoardRows";

/** The board's filters as the address holds them. */
export function useBoardFilters(rows: readonly BoardRow[], { params }: PropsParams) {
  const offer = useMemo(() => boardOffer(rows), [rows]);
  const { player, game, cat, games, cats, sample, sort } = params;
  const filters = useMemo(() => readBoardFilters({ player, game, cat, games, cats, sample, sort }, offer), [player, game, cat, games, cats, sample, sort, offer]);
  return { offer, filters };
}

/** Everything the board draws and does. It lives above the board, so its place outlasts an open player. */
export function useBoard({
  date,
  rows,
  games,
  state,
  pick,
  source,
  warm,
  offer,
  filters,
}: ReturnType<typeof useBoardFilters> & {
  date: string;
  rows: readonly BoardRow[];
  games: readonly ColumnGame[];
  state: PropsParams;
  pick: PropSelection;
  source: SearchSource;
  warm: (playerId: string) => void;
}) {
  const { params, setParams } = state;
  const query = readBoardSearch(params);
  const onBoard = params.player == null;
  const place = useRef<BoardPlace | null>(null);
  const { index, context } = source;
  const { stats, sample } = filters;

  const results = useMemo(() => (onBoard && query.trim() ? searchBoard(index, query, context, filters, offer) : null), [onBoard, query, index, context, filters, offer]);
  const list = useMemo(() => results?.list ?? boardProps(rows, filters), [results, rows, filters]);
  const performers = useMemo(() => boardPerformers(rows, { stats, sample }), [rows, stats, sample]);
  const examples = useMemo(() => boardExamples(index, offer), [index, offer]);
  const listed = useMemo(() => games.filter((tile) => tile.hasPlayers), [games]);
  const shownStats = results?.stats ?? stats;
  const shownSample = results?.sample ?? sample;

  const without = (kind: QueryChip["kind"]) => results?.chips.find((chip) => chip.kind === kind)?.without;
  /** A menu takes over from the same choice typed in the search. */
  const apply = (change: Partial<BoardFilters>, typed?: QueryChip["kind"]) => {
    const rest = typed ? without(typed) : undefined;
    void setParams({ ...writeBoardFilters({ ...filters, ...change }), ...(rest === undefined ? {} : { find: rest || null }) });
  };
  const setStats = (next: readonly BoardStat[]) => apply({ stats: next }, "stat");

  const patchFor = (hit: SlateHit) => {
    if (!hit.tonight) {
      if (hit.kind === "player") return { ...source.elsewhere(hit), ...chartSamplePatch(shownSample) };
      const kept = writeBoardFilters({ ...filters, games: [hit.gameId], stats: shownStats, sample: shownSample });
      return { ...source.elsewhere(hit), ...kept };
    }
    if (hit.kind === "game") return boardGamePatch(filters, hit.gameId, results, offer);
    return pick.rowPatch(hit.id, hit.row?.stat ?? shownStats[0]!, shownSample);
  };
  const search = usePlayersSearch(source, { query, setQuery: (next) => void setParams({ find: next.trim() ? next : null }), patchFor });

  return {
    offer,
    filters,
    games: listed,
    list,
    count: boardCount(list),
    performers: results ? [] : performers,
    results,
    search,
    examples,
    /** The stats and sample on screen. */
    stats: shownStats,
    sample: shownSample,
    gamesLabel: gamesLabel(filters.games, (id) => listed.find((tile) => tile.game.id === id)?.label ?? id),
    statsLabel: statsLabel(shownStats),
    /** Names this set of rows. */
    view: [date, filters.games.join(), stats.join(), sample, writeBoardSort(filters.sort), query.trim()].join("|"),
    place,
    changed: !isDefaultBoard(filters) || query !== "",
    reset: () => void setParams({ ...writeBoardFilters(DEFAULT_BOARD_FILTERS), find: null }),
    toggleGame: (id: string) => apply({ games: toggleBoardGame(filters.games, id, offer.games) }),
    allGames: () => apply({ games: [] }),
    toggleStat: (stat: BoardStat) => setStats(toggleBoardStat(shownStats, stat, offer.stats)),
    onlyStat: (stat: BoardStat) => setStats(onlyBoardStat(stat)),
    allStats: () => setStats(allBoardStats(offer.stats)),
    resetStats: () => setStats(DEFAULT_BOARD_FILTERS.stats),
    setSample: (next: BoardSample) => apply({ sample: next }, "sample"),
    setSort: (sort: BoardSort | null) => apply({ sort }),
    cycleSort: (key: BoardSortKey) => apply({ sort: nextBoardSort(filters.sort, key) }),
    hrefFor: (row: BoardProp) => source.href(pick.rowPatch(row.id, row.on, shownSample)),
    open: (row: BoardProp) => {
      if (results) source.remember({ kind: "player", id: row.id });
      pick.openRow(row.id, row.on, shownSample);
    },
    warm,
  };
}

export type BoardModel = ReturnType<typeof useBoard>;
