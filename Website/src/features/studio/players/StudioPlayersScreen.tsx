"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { PlayerChange } from "@/components/research/players/PropRoster";
import { usePropsParams } from "@/components/research/players/propsParams";
import { usePropSelection } from "@/components/research/players/usePropSelection";
import { useRecentStore } from "@/components/shell/recentStore";
import type { League, SlateDate, StatId } from "@/data/types";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { gameOpener } from "@/lib/research/broadcast/broadcastProps";
import { playerBoardStandOuts } from "@/lib/research/standOuts/playerBoard";
import { routes, studioLinks } from "@/lib/routes";
import { useSearchIndex } from "../shared/searchIndexStore";
import { useMatchupHref } from "../shared/useMatchupHref";
import { useStampStudio } from "../studioParams";
import { PlayerGameBar } from "./PlayerGameBar";
import { usePlayerNight } from "./playerNightStore";
import { pendingPlayer } from "./pendingPlayer";
import { PlayersNightPaint } from "./PlayersNightPaint";
import { PlayersPending } from "./PlayersPending";
import { pauseIdlePrefetch, resumeIdlePrefetch, warmPlayer } from "./prefetchNights";
import { useRailRows } from "./railRowsStore";
import { useNightResearch } from "./useNightResearch";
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
  const matchupHref = useMatchupHref(league.id);
  const stamp = useStampStudio();
  const { setParams, query, category, sort } = state;
  const namedId = state.params.player;
  const { night, nightAgrees, urlDate, loadedPlayer: nightPlayer } = usePlayersNightView({ server, loadedPlayer, queryDate: state.params.date, namedId });
  const { date, today, version, games, matchups, rows } = night;
  const { research, settled, board } = useNightResearch({
    league: league.id, date, version, games, matchups, researchById: night.research, namedId, loadedPlayer: nightPlayer, active: nightAgrees,
  });
  const pick = usePropSelection(board, today, state);
  const onBoard = namedId == null;
  useWarmPlayers({ league: league.id, date, today, rows, active: nightAgrees });
  useEffect(() => {
    if (nightAgrees) resumeIdlePrefetch();
    else pauseIdlePrefetch();
  }, [nightAgrees]);
  const namedOnNight = namedId == null || board.some((game) => game.players.some((player) => player.id === namedId));
  const playerGame = board.find((game) => game.players.some((player) => player.id === pick.selectedId)) ?? null;
  const setLastPlayer = useRecentStore((store) => store.setLastPlayer);
  useEffect(() => {
    if (!nightAgrees || onBoard || !namedOnNight || !pick.selectedId || !playerGame?.id) return;
    setLastPlayer({ id: pick.selectedId, gameId: playerGame.id, date: date });
  }, [nightAgrees, namedOnNight, onBoard, pick.selectedId, playerGame?.id, date, setLastPlayer]);
  const featured = useMemo(() => {
    const stats: Record<string, StatId> = {};
    for (const game of board) for (const player of game.players) if (player.prop) stats[player.id] = player.prop.stat;
    return stats;
  }, [board]);
  const dated = date === today ? undefined : date;
  const boardStandOuts = useMemo(() => playerBoardStandOuts(rows, studioLinks(league.id, dated)), [rows, league.id, dated]);
  const publish = usePlayerNight((store) => store.publish);
  useLayoutEffect(() => {
    if (!nightAgrees) return;
    rememberVisitedNight({ date, version, today, games, matchups, rows, research });
    publish({ date, today, fallbackId: pick.fallbackId, research, featured, settled, board: boardStandOuts });
  }, [nightAgrees, date, version, today, games, matchups, rows, research, settled, publish, pick.fallbackId, featured, boardStandOuts]);
  useLayoutEffect(() => {
    if (nightAgrees) notePaintedNight(date);
  }, [nightAgrees, date]);
  useLayoutEffect(() => () => notePaintedNight(null), []);
  const boardHref = (patch: Record<string, string | null>) =>
    routes.studioPlayersBoard(league.id, state.params as Record<string, string | null | undefined>, patch);
  const gameHref = (id: string) => {
    const target = board.find((item) => item.id === id);
    if (!target || !pick.selectedId) return stamp(boardHref({ player: null, game: null, stat: null }));
    const home = board.find((item) => item.players.some((player) => player.id === pick.selectedId));
    if (target.players.some((player) => player.id === pick.selectedId)) return stamp(boardHref({ game: home && id === home.id ? null : id }));
    return stamp(boardHref({ player: gameOpener(target) ?? target.players[0]?.id ?? null, game: null, stat: null }));
  };
  const roster = {
    brief: true as const, league: league.id, game: pick.rosterGame, side: pick.side, selectedId: pick.selectedId, query, category, sort,
    onQuery: (value: string) => void setParams({ q: value.trim() ? value : null }),
    onCategory: (value: typeof category) => void setParams({ cat: value === "ALL" ? null : value }),
    onSort: (value: typeof sort) => void setParams({ sort: value === "slate" ? null : value }),
    onSide: pick.setSide, onSelect: pick.chooseFromRoster, hrefFor: (id: string) => boardHref({ player: id, game: null, stat: null }),
  };
  const page = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  useScrollMemory(detail, "detail");
  const activeGame = games.find((game) => game.id === (pick.activeGame?.id ?? null));
  const railRows = useRailRows((store) => store.rows);
  const searchIndex = useSearchIndex();
  const waiting = pendingPlayer(namedId ?? "", [...rows, ...railRows], searchIndex?.players ?? []);
  const chartWaiting = Boolean(namedId && namedOnNight && research[namedId] == null && namedId !== nightPlayer && !settled.has(namedId));

  if (!nightAgrees) {
    return <PlayersPending dates={dates} selectedDate={urlDate} onSelectDate={pick.selectDate} player={namedId ? waiting : null} board={onBoard} />;
  }

  return (
    <PlayersNightPaint
      leagueId={league.id}
      dates={dates}
      date={date}
      today={today}
      rows={rows}
      board={board}
      games={games}
      page={page}
      detail={detail}
      onSelectDate={pick.selectDate}
      game={onBoard ? undefined : { night: games, selectedId: pick.activeGame?.id ?? null, onSelect: pick.selectGame, hrefFor: gameHref, lead: activeGame ? { label: "Research matchup", href: matchupHref(activeGame, dated, games[0]?.id) } : undefined, wideOnly: true }}
      playerName={onBoard || !board.some((game) => game.players.length > 0) ? null : (namedOnNight ? pick.selected?.name : waiting?.name) ?? null}
      onAllPlayers={onBoard ? undefined : pick.showBoard}
      allPlayersHref={onBoard ? undefined : boardHref({ player: null, game: null, stat: null })}
      onBoard={onBoard}
      hasPlayers={board.some((game) => game.players.length > 0)}
      query={query}
      category={category}
      sort={sort}
      onQuery={roster.onQuery}
      onCategory={roster.onCategory}
      onSort={roster.onSort}
      onSelectPlayer={pick.selectPlayer}
      onWarmPlayer={(id) => void warmPlayer({ league: league.id, date, today, playerId: id })}
      chartWaiting={chartWaiting}
      waiting={waiting}
      namedOnNight={namedOnNight}
      selected={pick.selected}
      partner={pick.partner}
      roster={roster}
      changePlayer={<PlayerChange current={pick.selected} touch {...roster} />}
      research={pick.selectedId ? (research[pick.selectedId] ?? null) : null}
      namedId={namedId}
      state={state}
      nextGame={activeGame ? <PlayerGameBar game={activeGame} night={games} onSelect={pick.selectGame} hrefFor={gameHref} lead={{ label: "Research matchup", href: matchupHref(activeGame, dated, games[0]?.id) }} /> : null}
      expected={playerGame?.lineup === "projected"}
      onSwap={pick.swap}
    />
  );
}
