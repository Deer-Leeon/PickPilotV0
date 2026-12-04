"use client";

import { BookBadge } from "@/components/media/BookBadge";
import { oddsPrice } from "@/components/research/PriceButton";
import { GradeBadge } from "@/components/ui/Badge";
import type { PlayerProp } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { OddsButton } from "./OddsButton";

/** The featured over, saved into the slip, with its season hit rate underneath. A missing price is left off. */
export function FeaturedOverPill({
  league,
  playerId,
  playerName,
  prop,
  opponent,
  home,
  hits,
  align = "start",
}: {
  league: string;
  playerId: string;
  playerName: string;
  prop: PlayerProp | null;
  opponent: string;
  home: boolean;
  /** Season hits on this over. Left out when the sample is empty. */
  hits?: { hits: number; total: number } | null;
  align?: "start" | "end";
}) {
  const { legs, toggle } = useSlip();
  if (!prop || prop.over.price === 0) return null;
  const leg = propLeg({
    league,
    playerId,
    playerName,
    stat: prop.stat,
    line: prop.line,
    side: "over",
    price: prop.over.price,
    book: prop.over.book,
    matchup: home ? `vs ${opponent}` : `@ ${opponent}`,
  });
  const saved = legs.some((item) => item.id === leg.id);
  const rate = hits && hits.total > 0 ? formatPercent(hits.hits / hits.total) : null;
  const stat = STAT_FAMILIES[prop.stat].shortLabel;
  return (
    <div className={cn("flex flex-col gap-1", align === "end" ? "items-end" : "items-start")}>
      <OddsButton saved={saved} onToggle={() => toggle(leg)} label={`${playerName} over ${prop.line} ${stat} at ${formatOdds(prop.over.price)} ${prop.over.book}`} className="px-2.5 py-1.5 text-label">
        <span className="font-semibold">
          O {prop.line} {stat}
        </span>
        <span className={oddsPrice}>
          {formatOdds(prop.over.price)}
        </span>
        <BookBadge book={prop.over.book} />
        <GradeBadge grade={prop.grade} />
      </OddsButton>
      {rate ? <span className="text-caption text-fg-subtle">Over in {rate} this season</span> : null}
    </div>
  );
}
