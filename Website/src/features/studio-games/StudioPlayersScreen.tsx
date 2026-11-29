"use client";

import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, PlayerResearch, SlateDate, StatId } from "@/data/types";
import { cn } from "@/lib/cn";
import { StudioDockedSlip } from "./StudioDockedSlip";
import { StudioLogChart } from "./StudioLogChart";
import { StudioMatchupCard } from "./StudioMatchupCard";
import { StudioPlayerHero } from "./StudioPlayerHero";
import { StudioPlayerRosterRail } from "./StudioPlayerRosterRail";
import { StudioPropMarketsCard } from "./StudioPropMarketsCard";
import { StudioShell } from "./StudioShell";
import { StudioRosterBoard, type StudioBoard } from "./StudioRosterBoard";
import { studioChoice, studioChoiceOn } from "./StudioParts";
import { filterRoster, orderProps, type StudioRosterPlayer } from "./studioPlayer";
import { useStudioPlayers } from "./studioParams";

/** The player matrix: a roster rail, the selected research, and the docked slip. */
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
  const [stat, setStat] = useState<StatId | null>(null);
  const [statPlayer, setStatPlayer] = useState(playerId);
  if (statPlayer !== playerId) {
    setStatPlayer(playerId);
    setStat(null);
  }
  const active = research && research.player.id === playerId ? research : null;
  const ordered = active ? orderProps(active.props, active.gameLog) : [];
  const prop = ordered.find((item) => item.stat === stat) ?? ordered[0] ?? null;
  const shownBoards = boards
    .filter((board) => night.some((game) => game.id === board.game.id) && (!gameId || board.game.id === gameId))
    .sort((a, b) => a.game.startsAt.localeCompare(b.game.startsAt));

  return (
    <StudioShell league={league} active="props" dates={dates} selectedDate={selectedDate} onSelectDate={selectDate} slate={night} gameId={gameId} onSelectGame={selectGame} allGames>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <StudioPlayerRosterRail players={pool} playerId={playerId} onSelect={selectPlayer} />
        <div className={cn("min-h-0 flex-1 bg-[#090C12] px-4 py-3", view === "research" ? "flex flex-col overflow-y-auto xl:overflow-hidden" : "overflow-y-auto")}>
          <div role="tablist" aria-label="Players view" className="mb-3 inline-flex shrink-0 gap-1">
            {([
              ["research", "Player Research"],
              ["board", "Slate Board"],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={cn("px-3 py-1.5 text-[12px]", view === id ? studioChoiceOn : cn(studioChoice, "text-zinc-300"))}>
                {label}
              </button>
            ))}
          </div>
          {view === "board" ? (
            <StudioRosterBoard league={league.id} boards={shownBoards} playerId={playerId} onSelect={selectPlayer} />
          ) : active ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="shrink-0">
                <StudioPlayerHero league={league.id} research={active} date={dated} />
              </div>
              <div className="mt-3 grid min-h-0 flex-1 grid-cols-1 gap-3 xl:grid-cols-12">
                <div className="min-h-0 xl:col-span-5 xl:overflow-y-auto">
                  <StudioPropMarketsCard
                    league={league.id}
                    playerId={active.player.id}
                    playerName={active.player.name}
                    matchup={active.isHome ? `vs ${active.opponent.abbr}` : `@ ${active.opponent.abbr}`}
                    props={ordered}
                    log={active.gameLog}
                    stat={prop?.stat ?? null}
                    onSelect={setStat}
                  />
                </div>
                <div className="flex min-h-0 flex-col gap-3 xl:col-span-7">
                  <div className="shrink-0">
                    <StudioLogChart prop={prop} log={active.gameLog} upcoming={active.upcoming} position={active.player.matchupPosition} />
                  </div>
                  <div className="min-h-0 xl:flex-1">
                    <StudioMatchupCard research={active} />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState title="No players posted" description="The roster opens once a game is on the slate." />
          )}
        </div>
        <StudioDockedSlip games={games} />
      </div>
    </StudioShell>
  );
}
