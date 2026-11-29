"use client";

import type { Game, InjuryReportEntry } from "@/data/types";
import { StudioSlateGrid, StudioTipMark } from "./StudioSlateBoard";
import { venueLine } from "./venueLine";

/** The same two-row slate as the games card, with the venue beside the tip. */
export function StudioMatchupHero({
  league,
  game,
  awayInjuries,
  homeInjuries,
}: {
  league: string;
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-3">
        <StudioTipMark startsAt={game.startsAt} network={game.network} />
        <p className="text-[11px] text-warm-muted tabular-nums">{venueLine(game)}</p>
      </div>
      <StudioSlateGrid league={league} game={game} awayInjuries={awayInjuries} homeInjuries={homeInjuries} />
    </section>
  );
}
