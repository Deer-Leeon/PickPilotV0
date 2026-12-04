"use client";

import type { Ref } from "react";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { bettingTrends } from "@/lib/research/studio/matchupSignals";
import { card, sectionTitle } from "../shared/styles";
import { MatchupSection } from "./MatchupSection";
import { StudioMainLinesCard } from "./StudioMainLinesCard";
import { StudioPeriodLines } from "./StudioPeriodLines";
import type { StudioMatchupBundle } from "./studioDuel";

/** The first section: the main lines with their books, then the half and quarter lines and the trends they show. */
export function StudioMatchupOdds({
  league,
  game,
  bundle,
  mainLinesRef,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  /** The page's header shows a slim copy of the main lines once this card has scrolled away. */
  mainLinesRef?: Ref<HTMLElement>;
}) {
  const trends = bettingTrends(game, bundle.spread, bundle.total, bundle.derivatives);
  return (
    <MatchupSection section="odds">
      <div className="@container flex flex-col gap-4">
        <StudioMainLinesCard ref={mainLinesRef} league={league} game={game} awayInjuries={bundle.awayInjuries} homeInjuries={bundle.homeInjuries} />
        <section className={cn(card, "p-5")}>
          <h3 className={sectionTitle}>Period lines and trends</h3>
          <StudioPeriodLines league={league} game={game} derivatives={bundle.derivatives} />
          {trends.length > 0 ? (
            <ul className="mt-4 grid grid-cols-1 gap-2 @md:grid-cols-2">
              {trends.map((trend) => (
                <li key={trend} className="rounded-lg bg-inset px-3 py-2 text-label text-fg-soft tabular-nums">
                  {trend}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>
    </MatchupSection>
  );
}
