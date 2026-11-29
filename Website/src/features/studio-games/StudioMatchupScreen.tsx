"use client";

import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate, StatWindow } from "@/data/types";
import { cn } from "@/lib/cn";
import { PositionalDuelMatrix } from "./PositionalDuelMatrix";
import { EDGE_STATS, type EdgeStat } from "./scoringEdge";
import { StudioAltLines } from "./StudioAltLines";
import { StudioDockedSlip } from "./StudioDockedSlip";
import { StudioMatchupHero } from "./StudioMatchupHero";
import { StudioShell } from "./StudioShell";
import type { StudioMatchupBundle } from "./studioDuel";
import { useStudioMatchup } from "./studioParams";

/** The positional battleground for the game in the URL, with the docked slip. */
export function StudioMatchupScreen({
  league,
  dates,
  games,
  bundles,
}: {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  bundles: readonly StudioMatchupBundle[];
}) {
  const { selectedDate, selectDate, night, gameId, selectGame } = useStudioMatchup(dates, games);
  const bundle = bundles.find((entry) => entry.gameId === gameId);
  const game = night.find((entry) => entry.id === gameId);
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
  const [lines, setLines] = useState(false);
  const [stat, setStat] = useState<EdgeStat>("PTS");
  const [sample, setSample] = useState<StatWindow>("season");
  const [full, setFull] = useState(false);

  return (
    <StudioShell
      league={league}
      active="matchup"
      dates={dates}
      selectedDate={selectedDate}
      onSelectDate={selectDate}
      slate={night}
      gameId={gameId}
      onSelectGame={selectGame}
    >
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#090C12] px-4 py-3">
          {game && bundle ? (
            <>
              <StudioMatchupHero league={league.id} game={game} awayInjuries={bundle.awayInjuries} homeInjuries={bundle.homeInjuries} />
              <div className="flex shrink-0 items-center justify-between gap-3 py-2">
                <div className="flex rounded-full bg-white/[0.04] p-0.5 text-[11px]">
                  <button type="button" aria-pressed={!lines} onClick={() => setLines(false)} className={cn("rounded-full px-3 py-1", !lines ? "bg-white/10 text-white" : "text-warm-muted")}>
                    Positional Duels
                  </button>
                  <button type="button" aria-pressed={lines} onClick={() => setLines(true)} className={cn("rounded-full px-3 py-1", lines ? "bg-white/10 text-white" : "text-warm-muted")}>
                    Team & Alt Lines
                  </button>
                </div>
                {lines ? null : (
                  <div className="flex items-center gap-2">
                    <div className="flex rounded-full bg-white/[0.04] p-0.5 text-[11px]">
                      {([
                        ["l3", "L3"],
                        ["l5", "L5"],
                        ["season", "Season"],
                      ] as const).map(([id, label]) => (
                        <button key={id} type="button" aria-pressed={sample === id} onClick={() => setSample(id)} className={cn("rounded-full px-2.5 py-1", sample === id ? "bg-white/10 text-white" : "text-warm-muted")}>
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex rounded-full bg-white/[0.04] p-0.5 text-[11px]">
                      {EDGE_STATS.map((entry) => (
                        <button key={entry} type="button" aria-pressed={stat === entry} onClick={() => setStat(entry)} className={cn("rounded-full px-2.5 py-1 tabular-nums", stat === entry ? "bg-white/10 text-white" : "text-warm-muted")}>
                          {entry}
                        </button>
                      ))}
                    </div>
                    <div className="flex rounded-full bg-white/[0.04] p-0.5 text-[11px]">
                      <button type="button" aria-pressed={!full} onClick={() => setFull(false)} className={cn("rounded-full px-3 py-1", !full ? "bg-white/10 text-white" : "text-warm-muted")}>
                        Starters
                      </button>
                      <button type="button" aria-pressed={full} onClick={() => setFull(true)} className={cn("rounded-full px-3 py-1", full ? "bg-white/10 text-white" : "text-warm-muted")}>
                        Full rotation
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className={cn("min-h-0 flex-1", lines ? "overflow-hidden" : "overflow-y-auto")}>
              {lines ? (
                <StudioAltLines
                  league={league.id}
                  game={game}
                  awayTeam={bundle.awayTeam}
                  homeTeam={bundle.homeTeam}
                  derivatives={bundle.derivatives}
                  spread={bundle.spread}
                  total={bundle.total}
                  date={dated}
                  awayInjuries={bundle.awayInjuries}
                  homeInjuries={bundle.homeInjuries}
                  players={[...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench].map((entry) => ({ id: entry.player.player.id, name: entry.player.player.name }))}
                />
              ) : (
                <PositionalDuelMatrix
                  league={league.id}
                  game={game}
                  date={dated}
                  stat={stat}
                  sample={sample}
                  awayStarters={bundle.awayStarters}
                  homeStarters={bundle.homeStarters}
                  awayBench={bundle.awayBench}
                  homeBench={bundle.homeBench}
                  awayTeam={bundle.awayTeam}
                  homeTeam={bundle.homeTeam}
                  awayInjuries={bundle.awayInjuries}
                  homeInjuries={bundle.homeInjuries}
                />
              )}
              </div>
            </>
          ) : (
            <EmptyState title="No games posted" description="The battleground opens once a game is on the slate." />
          )}
        </div>
        <StudioDockedSlip games={games} surface="bg-[#101520]" />
      </div>
    </StudioShell>
  );
}
