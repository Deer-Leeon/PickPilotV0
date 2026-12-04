"use client";

import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import type { Game, GameRosters, League, SlateDate } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import type { BroadcastView as View } from "../broadcastParams";
import { BroadcastContextBar } from "../shell/BroadcastContextBar";
import { BroadcastMapBand } from "./BroadcastMapBand";
import { BroadcastMapView } from "./BroadcastMapView";
import { BroadcastSlateBoard } from "./BroadcastSlateBoard";
import { selectedBroadcastGame } from "@/lib/research/broadcast/broadcast";
import { matchesSlateFilter, type SlateFilter } from "@/lib/research/broadcast/slateFilter";
import { useStepKeys } from "../shell/useStepKeys";
import { useBroadcastMatchupHref } from "../useBroadcastMatchupHref";

interface BroadcastViewProps {
  league: League;
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  games: readonly Game[];
  foregroundId: string | null;
  onSelectGame: (gameId: string) => void;
  view: View;
  onView: (view: View) => void;
  rosters: Record<string, GameRosters>;
}

/**
 * The command center: the board of games and prices, under one line about the
 * night. `?view=map` fills the page with the map. A row and its flight light
 * each other.
 */
export function BroadcastView({
  league,
  dates,
  selectedDate,
  onSelectDate,
  games,
  foregroundId,
  onSelectGame,
  view,
  onView,
  rosters,
}: BroadcastViewProps) {
  const [litId, setLitId] = useState<string | null>(null);
  const matchupHref = useBroadcastMatchupHref(league.id);
  const switchView = (next: View) => {
    setLitId(null);
    onView(next);
  };
  // The board shows every price, injury chip and team a stand-out points at; the full map shows none of them.
  useLocateStandOut((_targets, event) => {
    if (view !== "map") return;
    event.preventDefault();
    switchView("board");
  });
  const game = selectedBroadcastGame(games, foregroundId);
  const date = dates.find((entry) => entry.date === selectedDate);
  const [filter, setFilter] = useState<SlateFilter>("all");
  const visible = games.filter((entry) => matchesSlateFilter(entry, filter));
  const visibleKey = visible.map((entry) => entry.id).join("\n");
  useStepKeys({ ids: visible.map((entry) => entry.id), selectedId: game?.id ?? null, onSelect: onSelectGame, wrap: true, digits: true, enabled: Boolean(game) });
  useEffect(() => {
    const ids = visibleKey ? visibleKey.split("\n") : [];
    if (!game || ids.includes(game.id) || !ids[0]) return;
    const nextId = ids[0];
    const frame = requestAnimationFrame(() => onSelectGame(nextId));
    return () => cancelAnimationFrame(frame);
  }, [game, onSelectGame, visibleKey]);

  const dated = date?.isToday ? undefined : selectedDate;

  return (
    <>
      <BroadcastContextBar
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        game={
          game
            ? {
                night: games,
                selectedId: game.id,
                onSelect: onSelectGame,
                lead: { label: "Research matchup", href: matchupHref(game.id, dated) },
              }
            : undefined
        }
      />
      {games.length === 0 || !game ? (
        <div className="flex flex-1 items-center justify-center px-6">
          <EmptyState
            title={`No games posted for ${date && !date.isToday ? formatWeekdayDate(date.date) : "this date"}`}
            description="Lines appear here once the books post them, usually the evening before."
            className="max-w-md"
          />
        </div>
      ) : (
        <>
          <BroadcastMapBand games={games} game={game} onView={switchView} />
          {view === "map" ? (
            <BroadcastMapView
              games={games}
              game={game}
              litId={litId}
              onLight={setLitId}
              onSelectGame={onSelectGame}
              filter={filter}
              matchupHref={matchupHref(game.id, dated)}
            />
          ) : (
            <BroadcastSlateBoard
            league={league.id}
            games={games}
            rosters={rosters}
            selectedId={game.id}
            onSelectGame={onSelectGame}
            litId={litId}
            onLight={setLitId}
            filter={filter}
            onFilter={setFilter}
            dated={dated}
            />
          )}
        </>
      )}
    </>
  );
}
