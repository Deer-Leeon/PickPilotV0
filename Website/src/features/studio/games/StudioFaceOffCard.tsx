"use client";

import type { Game, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import { useMatchupHref } from "../shared/useMatchupHref";
import { StudioSlateGrid } from "../shared/StudioSlateGrid";
import { StudioTipMark } from "../shared/StudioTipMark";
import { card as cardSurface } from "../shared/styles";

export interface StudioCardData {
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
}

/**
 * One slate game. The top line says when it tips and leads into the matchup;
 * everything below it is a price that saves to the slip.
 */
export function StudioFaceOffCard({
  league,
  card,
  date,
  anchorId,
}: {
  league: string;
  card: StudioCardData;
  /** Date query, already omitted when the slate is tonight. */
  date?: string;
  /** First game of the night. Its matchup link leaves `?game=` out. */
  anchorId?: string;
}) {
  const { game } = card;
  const matchupHref = useMatchupHref(league);
  const href = matchupHref(game, date, anchorId);

  return (
    <article className={cn(cardSurface, "@container")} aria-label={`${game.away.team.fullName} at ${game.home.team.fullName}`}>
      <div className="flex items-center justify-between gap-3 pt-3 pr-3 pl-4 @3xl:pl-5">
        <StudioTipMark startsAt={game.startsAt} network={game.network} />
        <ResearchMatchupLink href={href} />
      </div>
      <StudioSlateGrid league={league} game={game} awayInjuries={card.awayInjuries} homeInjuries={card.homeInjuries} labels={false} />
    </article>
  );
}
