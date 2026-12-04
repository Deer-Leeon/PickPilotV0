"use client";

import { useEffect, useRef, useState } from "react";
import { useRecentStore } from "@/components/shell/recentStore";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonTabs } from "@/components/ui/Tabs";
import type { Game, League, PlayerResearch, SlateDate } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { breakdownForTarget } from "@/lib/research/studio/breakdownLabels";
import { StudioContextBar } from "../shell/StudioContextBar";
import { StudioPlayerPicker } from "./StudioPlayerPicker";
import { StudioPlayerResearch } from "./StudioPlayerResearch";
import { StudioPlayerRosterRail } from "./StudioPlayerRosterRail";
import { StudioRosterBoard, type StudioBoard } from "./StudioRosterBoard";
import { filterRoster, type StudioRosterPlayer } from "@/lib/research/studio/studioPlayer";
import { useMatchupHref } from "../shared/useMatchupHref";
import { useStudioPlayers, useStudioPlayerView } from "../studioParams";

const VIEW_TABS = [
  { value: "research", label: "Player research" },
  { value: "board", label: "Slate board" },
] as const;

/** The player matrix: a roster rail (a picker row and sheet below 1024px) and the selected research. */
export function StudioPlayersScreen({
  league,
  dates,
  games,
  roster,
  boards,
  research,
}: {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  roster: readonly StudioRosterPlayer[];
  boards: readonly StudioBoard[];
  research: PlayerResearch | null;
}) {
  const { selectedDate, selectDate, night, gameId, selectGame, playerId, selectPlayer } = useStudioPlayers(dates, games, roster);
  const [view, setView] = useState<"research" | "board">("research");
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
  const pool = filterRoster(
    roster.filter((player) => night.some((game) => game.id === player.gameId)),
    gameId,
  );
  const active = research && research.player.id === playerId ? research : null;
  const current = pool.find((player) => player.id === playerId) ?? null;
  const matchupGame = night.find((game) => game.id === (gameId ?? current?.gameId));
  const matchupHref = useMatchupHref(league.id);
  const setLastPlayer = useRecentStore((state) => state.setLastPlayer);
  const currentId = current?.id;
  const currentGame = current?.gameId;
  useEffect(() => {
    if (currentId && currentGame) setLastPlayer({ id: currentId, gameId: currentGame, date: selectedDate });
  }, [currentId, currentGame, selectedDate, setLastPlayer]);
  const shownBoards = boards
    .filter((board) => night.some((game) => game.id === board.game.id) && (!gameId || board.game.id === gameId))
    .sort((a, b) => a.game.startsAt.localeCompare(b.game.startsAt));
  const { breakdown, setBreakdown } = useStudioPlayerView();
  // Every stand-out points into the research: from the board it switches back,
  // and one about a split or similar players opens the breakdown view that lists it.
  useLocateStandOut((targets, event) => {
    const listing = breakdownForTarget(targets[0] ?? "");
    const opensBreakdown = listing !== null && listing !== breakdown;
    if (view === "research" && !opensBreakdown) return;
    event.preventDefault();
    setView("research");
    if (opensBreakdown) setBreakdown(listing);
  });
  const scroller = useRef<HTMLDivElement>(null);
  const pickFromSheet = (id: string) => {
    selectPlayer(id);
    scroller.current?.scrollTo({ top: 0 });
  };

  return (
    <>
      <StudioContextBar
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
        game={{
          night,
          selectedId: gameId,
          shownId: current?.gameId,
          allGames: true,
          onSelect: selectGame,
          lead: matchupGame ? { label: "Research matchup", href: matchupHref(matchupGame, dated, night[0]?.id) } : undefined,
        }}
        player={current?.name}
        playerFrom="lg"
      />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <StudioPlayerRosterRail players={pool} playerId={playerId} onSelect={selectPlayer} />
        <div ref={scroller} className="@container min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-4 sm:px-6">
          <StudioPlayerPicker players={pool} player={current} onSelect={pickFromSheet} />
          <ButtonTabs label="Players view" tabs={VIEW_TABS} value={view} onChange={setView} size="md" className="mb-3 shrink-0" />
          {view === "board" ? (
            <StudioRosterBoard league={league.id} boards={shownBoards} playerId={playerId} onSelect={selectPlayer} />
          ) : active ? (
            <StudioPlayerResearch league={league.id} research={active} date={dated} />
          ) : (
            <EmptyState className="rounded-xl bg-card" title="No players posted" description="The roster opens once a game is on the slate." />
          )}
        </div>
      </div>
    </>
  );
}
