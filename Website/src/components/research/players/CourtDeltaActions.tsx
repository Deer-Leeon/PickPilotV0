"use client";

import { useSearchParams } from "next/navigation";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { formatOdds } from "@/lib/research/odds";
import { seasonFromQuery } from "@/lib/season";

/** Puts the player across from him in front. */
export function SwapAcross({ onSwap }: { onSwap: () => void }) {
  return (
    <button
      type="button"
      onClick={onSwap}
      className={cn(
        "shrink-0 rounded-lg bg-raised px-2.5 py-1 text-caption font-medium text-fg-muted hover:bg-tint hover:text-fg active:bg-tint",
        touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:px-3"),
      )}
    >
      Swap
    </button>
  );
}

/** A player's over, in A's or B's colour, saved to the slip on tap. */
export function OverButton({ league, player, slot }: { league: string; player: BroadcastPropPlayer; slot: "A" | "B" }) {
  const { legs, toggle } = useSlip();
  const season = seasonFromQuery(useSearchParams().get("season"));
  const touch = touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:px-3");
  const prop = player.prop;
  if (!prop || prop.overPrice === 0) return null;
  const leg = propLeg({
    league,
    playerId: player.id,
    playerName: player.name,
    stat: prop.stat,
    line: prop.line,
    side: "over",
    price: prop.overPrice,
    book: prop.overBook,
    season,
    matchup: `${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`,
    hits: player.hits?.hits,
    sample: player.hits?.total,
  });
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(leg)}
      className={cn(
        "rounded-full px-2 py-1.5 text-caption font-semibold",
        touch,
        saved
          ? slot === "A" ? "bg-away text-selected-fg" : "bg-good text-on-good"
          : slot === "A" ? "bg-away/15 text-away" : "bg-good/15 text-good-pale",
      )}
    >
      {slot}: OVER {prop.line} ({formatOdds(prop.overPrice)}){saved ? " ✓" : ""}
    </button>
  );
}
