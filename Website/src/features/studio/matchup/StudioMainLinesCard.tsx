"use client";

import type { Game, InjuryReportEntry } from "@/data/types";
import { StudioSlateGrid } from "../shared/StudioSlateGrid";
import { nested } from "../shared/styles";

/** The same two-row slate as the games card. The tip sits in the page's header. */
export function StudioMainLinesCard({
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
    <section className={`${nested} overflow-hidden`}>
      <StudioSlateGrid league={league} game={game} awayInjuries={awayInjuries} homeInjuries={homeInjuries} labels layout="card" />
    </section>
  );
}
