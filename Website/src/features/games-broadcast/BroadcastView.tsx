"use client";

import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, GameRosters, League, SlateDate } from "@/data/types";
import { SlipSheet } from "@/features/slip/SlipPanel";
import { useSlip } from "@/features/slip/useSlip";
import { formatWeekdayDate } from "@/lib/format";
import { BroadcastHud } from "./BroadcastHud";
import { BroadcastMap } from "./BroadcastMap";
import { BroadcastShell } from "./BroadcastShell";
import { BroadcastSlateRail } from "./BroadcastSlateRail";
import { selectedBroadcastGame } from "./broadcast";
import { gameStandOut } from "./gameStandOut";
import { matchesSlateFilter, type SlateFilter } from "./slateFilter";
import { useBroadcastKeys } from "./useBroadcastKeys";

interface BroadcastViewProps {
  league: League;
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  games: readonly Game[];
  foregroundId: string | null;
  onSelectGame: (gameId: string) => void;
  rosters: Record<string, GameRosters>;
}

/**
 * The command center. The map and the card belong to this page. Choosing a
 * game does not restyle the original research screens.
 */
export function BroadcastView({
  league,
  dates,
  selectedDate,
  onSelectDate,
  games,
  foregroundId,
  onSelectGame,
  rosters,
}: BroadcastViewProps) {
  const game = selectedBroadcastGame(games, foregroundId);
  const { isOpen } = useSlip();
  const date = dates.find((entry) => entry.date === selectedDate);
  const [filter, setFilter] = useState<SlateFilter>("all");
  const visible = games.filter((entry) => matchesSlateFilter(entry, filter));
  const visibleKey = visible.map((entry) => entry.id).join("\n");
  useBroadcastKeys(visible, game?.id ?? null, onSelectGame);
  useEffect(() => {
    const ids = visibleKey ? visibleKey.split("\n") : [];
    if (!game || ids.includes(game.id) || !ids[0]) return;
    const nextId = ids[0];
    const frame = requestAnimationFrame(() => onSelectGame(nextId));
    return () => cancelAnimationFrame(frame);
  }, [game, onSelectGame, visibleKey]);

  return (
    <>
      <BroadcastShell league={league} active="games" dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} gameId={game?.id ?? null}>
        {games.length === 0 || !game ? (
          <div className="flex flex-1 items-center justify-center px-6">
            <EmptyState
              title={`No games posted for ${date && !date.isToday ? formatWeekdayDate(date.date) : "this date"}`}
              description="Lines appear here once the books post them, usually the evening before."
              className="max-w-md"
            />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <BroadcastSlateRail
              league={league.id}
              games={games}
              selectedId={game.id}
              filter={filter}
              onFilter={setFilter}
              onSelectGame={onSelectGame}
            />
            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            <BroadcastMap games={games} selectedId={game.id} onSelectGame={onSelectGame} filter={filter} />
            <BroadcastHud
              league={league.id}
              games={games}
              game={game}
              selectedDate={date}
              standOut={gameStandOut(rosters[game.id] ?? null, league.id)}
              onSelectGame={onSelectGame}
            />
            </div>
          </div>
        )}
      </BroadcastShell>
      <SlipSheet open={isOpen} />
    </>
  );
}
