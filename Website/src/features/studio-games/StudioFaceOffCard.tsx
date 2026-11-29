"use client";

import Link from "next/link";
import type { Game, InjuryReportEntry } from "@/data/types";
import { routes } from "@/lib/routes";
import { StudioSlateGrid, StudioTipMark } from "./StudioSlateBoard";

export interface StudioCardData {
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  awayPace: number | null;
  homePace: number | null;
}

/** One slate game: two team rows and the posted spread, moneyline, and total. */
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
  const href = routes.studioMatchup(league, game.id === anchorId ? undefined : game.id, date);

  return (
    <article className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720] transition-colors hover:border-white/[0.16]">
      <StudioSlateGrid
        league={league}
        game={game}
        awayInjuries={card.awayInjuries}
        homeInjuries={card.homeInjuries}
        leading={<StudioTipMark startsAt={game.startsAt} network={game.network} />}
      />
      <div className="flex items-center justify-end border-t border-white/[0.06] px-4 py-1.5">
        <Link href={href} className="text-[12px] text-amber-200 hover:text-amber-100">
          Matchup Studio →
        </Link>
      </div>
    </article>
  );
}
