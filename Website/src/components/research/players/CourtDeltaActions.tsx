"use client";

import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { propLeg } from "@/features/slip/legs";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { formatOdds } from "@/lib/research/odds";
/** Puts the player across from him in front. */
export function SwapAcross({ href, onSwap }: { href: string; onSwap: () => void }) {
  return (
    <a
      href={href}
      onClick={(event) => openPlayerClick(event, onSwap)}
      className={cn(
        "shrink-0 rounded-lg bg-raised px-2.5 py-1 text-caption font-medium text-fg-muted hover:bg-tint hover:text-fg active:bg-tint",
        touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:px-3"),
      )}
    >
      Swap
    </a>
  );
}

/** A player's over, in A's or B's colour, saved to the slip on tap. */
export function OverButton({ league, player, slot }: { league: string; player: BroadcastPropPlayer; slot: "A" | "B" }) {
  const { legs, toggle } = useSlip();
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
