"use client";

import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";
import { formatOdds } from "@/lib/research/odds";

/** Swap A and B, and clear B. Both wait for a player B. */
export function SwapClear({ hasB, onSwap, onClearB }: { hasB: boolean; onSwap: () => void; onClearB: () => void }) {
  const button = cn("text-caption text-fg-muted hover:text-fg disabled:opacity-40", touchClass(usePhoneLook(), "max-sm:min-h-11 max-sm:px-3"));
  return (
    <div className="flex shrink-0 gap-2">
      <button type="button" onClick={onSwap} disabled={!hasB} className={button}>
        ⇄ Swap
      </button>
      <button type="button" onClick={onClearB} disabled={!hasB} className={button}>
        × Clear B
      </button>
    </div>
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
