"use client";

import Link from "next/link";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import { SourceMark } from "@/components/ui/SourceMark";
import type { Game, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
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
 * One slate game. Clicking the card opens the matchup. A price still saves to
 * the slip, and the Research matchup link on the top line does the same as the card.
 */
export function StudioFaceOffCard({
  league,
  card,
  date,
  anchorId,
  nextSlate = false,
}: {
  league: string;
  card: StudioCardData;
  /** Date query, already omitted when the slate is tonight. */
  date?: string;
  /** First game of the night. Its matchup link leaves `?game=` out. */
  anchorId?: string;
  /** This night is the next one being played: today when it has games, otherwise the next night that does. */
  nextSlate?: boolean;
}) {
  const { game } = card;
  const matchupHref = useMatchupHref(league);
  const href = matchupHref(game, date, anchorId);

  return (
    <article
      className={cn(cardSurface, "@container relative overflow-hidden")}
      aria-label={`${game.away.rank != null ? `${game.away.rank} ` : ""}${game.away.team.fullName} at ${game.home.rank != null ? `${game.home.rank} ` : ""}${game.home.team.fullName}${game.neutral === true ? ", Neutral" : ""}`}
    >
      {/* For the pointer only: Research matchup is the same link for the keyboard and screen readers. */}
      <Link href={href} aria-hidden="true" tabIndex={-1} className="absolute inset-0 z-0 rounded-xl" />
      <div className="pointer-events-none relative z-10 flex items-center justify-between gap-3 pt-3 pr-3 pl-4 @3xl:pl-5">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          {nextSlate ? <SourceMark /> : null}
          <StudioTipMark startsAt={game.startsAt} network={game.network} status={game.status} />
          {game.neutral === true ? <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-caption font-semibold text-fg-muted">Neutral</span> : null}
        </span>
        <span className="pointer-events-auto shrink-0">
          <ResearchMatchupLink href={href} />
        </span>
      </div>
      <div className="pointer-events-none relative z-10">
        <StudioSlateGrid league={league} game={game} awayInjuries={card.awayInjuries} homeInjuries={card.homeInjuries} labels={false} />
      </div>
    </article>
  );
}
