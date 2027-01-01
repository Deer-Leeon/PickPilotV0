"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { usePropsParams } from "@/components/research/players/propsParams";
import { usePropSelection } from "@/components/research/players/usePropSelection";
import { useRecentStore } from "@/components/shell/recentStore";
import type { League, SlateDate, StatId } from "@/data/types";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { filteredBoardStandOuts } from "@/lib/research/standOuts/playerBoard";
import { columnStat, columnStats } from "@/lib/research/broadcast/playersColumn";
import { studioLinks } from "@/lib/routes";
import { useSearchIndex } from "../shared/searchIndexStore";
import { useBoard, useBoardFilters } from "./board/useBoard";
import { usePlayerNight } from "./playerNightStore";
import { pendingPlayer } from "./pendingPlayer";
import { PlayersNightPaint } from "./PlayersNightPaint";
import { PlayersPending } from "./PlayersPending";
import { pauseIdlePrefetch, resumeIdlePrefetch } from "./prefetchNights";
import { useRailRows } from "./railRowsStore";
import { useNightResearch } from "./useNightResearch";
import { usePlayersColumn } from "./usePlayersColumn";
import { usePlayersNightView, type ServerNight } from "./usePlayersNightView";
import { useWarmPlayers } from "./useWarmPlayers";
import { notePaintedNight, rememberVisitedNight } from "./visitedNights";

/** Tonight's board when the address names no player, and one player's chart once a row is opened. */
export function StudioPlayersScreen({
  league,
  dates,
  server,
  loadedPlayer,
}: {
  league: League;
  dates: readonly SlateDate[];
  /** The night the server read, with research for the named player. */
  server: ServerNight;
  loadedPlayer: string | null;
}) {
  const state = usePropsParams();
  const namedId = state.params.player;
  const { night, nightAgrees, urlDate, shown, loadedPlayer: nightPlayer } = usePlayersNightView({ server, loadedPlayer, queryDate: state.params.date, namedId, gameId: state.params.game });
  const { date, today, version, games, matchups, rows } = night;
  const { research, settled, board } = useNightResearch({
    league: league.id, date, version, games, matchups, researchById: night.research, namedId, shown, loadedPlayer: nightPlayer, active: nightAgrees,
  });
  const onBoard = namedId == null;
  const offered = useMemo(() => columnStats(rows), [rows]);
  const chartStat = onBoard ? null : (board.flatMap((entry) => entry.players).find((entry) => entry.id === namedId)?.prop?.stat ?? null);
  const stat = columnStat(state.params, offered, !onBoard, chartStat);
  const filtered = useBoardFilters(rows, state);
  const pick = usePropSelection(board, today, state, { stat, offered, filters: filtered.filters });
  useWarmPlayers({ league: league.id, date, today, rows, active: nightAgrees });
  useEffect(() => {
    if (nightAgrees) resumeIdlePrefetch();
    else pauseIdlePrefetch();
  }, [nightAgrees]);
  const { playerGame } = pick;
  const setLastPlayer = useRecentStore((store) => store.setLastPlayer);
  useEffect(() => {
    if (!nightAgrees || !pick.selectedId || !playerGame?.id) return;
    setLastPlayer({ id: pick.selectedId, gameId: playerGame.id, date: date });
  }, [nightAgrees, pick.selectedId, playerGame?.id, date, setLastPlayer]);
  const featured = useMemo(() => {
    const stats: Record<string, StatId> = {};
    for (const game of board) for (const player of game.players) if (player.prop) stats[player.id] = player.prop.stat;
    return stats;
  }, [board]);
  const dated = date === today ? undefined : date;
  const { player, game, cat, games: ticked, cats, sample, sort } = state.params;
  const boardStandOuts = useMemo(
    () => filteredBoardStandOuts(rows, { player, game, cat, games: ticked, cats, sample, sort }, studioLinks(league.id, dated)),
    [rows, player, game, cat, ticked, cats, sample, sort, league.id, dated],
  );
  const publish = usePlayerNight((store) => store.publish);
  useLayoutEffect(() => {
    if (!nightAgrees) return;
    rememberVisitedNight({ date, version, today, games, matchups, rows, research });
    publish({ date, today, fallbackId: pick.fallbackId, research, featured, offered, settled, board: boardStandOuts });
  }, [nightAgrees, date, version, today, games, matchups, rows, research, settled, publish, pick.fallbackId, featured, offered, boardStandOuts]);
  useLayoutEffect(() => {
    if (nightAgrees) notePaintedNight(date);
  }, [nightAgrees, date]);
  useLayoutEffect(() => () => notePaintedNight(null), []);
  const page = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  useScrollMemory(detail, "detail");
  const nav = usePlayersColumn({ league: league.id, date, today, games, rows, stat, offered, state, pick });
  const table = useBoard({ date, rows, games: nav.column.games, state, pick, source: nav.source, warm: nav.warm, ...filtered });
  const railRows = useRailRows((store) => store.rows);
  const searchIndex = useSearchIndex();
  const waiting = pendingPlayer(namedId ?? "", [...rows, ...railRows], searchIndex?.players ?? []);
  const chartWaiting = Boolean(namedId && playerGame && research[namedId] == null && namedId !== nightPlayer && !settled.has(namedId));

  if (!nightAgrees) {
    return <PlayersPending dates={dates} selectedDate={urlDate} onSelectDate={pick.selectDate} player={namedId ? waiting : null} board={onBoard} />;
  }

  return (
    <PlayersNightPaint
      leagueId={league.id}
      dates={dates}
      date={date}
      today={today}
      games={games}
      page={page}
      detail={detail}
      hasPlayers={board.some((game) => game.players.length > 0)}
      state={state}
      pick={pick}
      nav={nav}
      table={table}
      namedId={namedId}
      chartWaiting={chartWaiting}
      waiting={waiting}
      research={pick.selectedId ? (research[pick.selectedId] ?? null) : null}
    />
  );
}
