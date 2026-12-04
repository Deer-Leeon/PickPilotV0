"use client";

import type { Ref } from "react";
import type { Game, InjuryReportEntry } from "@/data/types";
import { venueLine } from "@/lib/research/studio/venueLine";
import { StudioSlateGrid } from "../shared/StudioSlateGrid";
import { card, sectionTitle } from "../shared/styles";

/** The same two-row slate as the games card, with the venue over it. The tip sits in the page's header. */
export function StudioMainLinesCard({
  league,
  game,
  awayInjuries,
  homeInjuries,
  ref,
}: {
  league: string;
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  ref?: Ref<HTMLElement>;
}) {
  return (
    <section ref={ref} className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-4">
        <h3 className={sectionTitle}>Main lines</h3>
        <p className="text-label text-fg-muted">{venueLine(game)}</p>
      </div>
      <StudioSlateGrid league={league} game={game} awayInjuries={awayInjuries} homeInjuries={homeInjuries} labels />
    </section>
  );
}
