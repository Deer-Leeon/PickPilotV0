"use client";

import { SideScroller } from "@/components/ui/SideScroller";
import type { Game } from "@/data/types";
import { SlateOddsCell } from "@/components/research/SlateOddsCell";
import { studioOddsLook } from "../shared/OddsButton";
import { fieldLabel } from "../shared/styles";

const MARKETS = [
  { market: "spread", label: "Spread", sides: ["away", "home"] },
  { market: "moneyline", label: "Moneyline", sides: ["away", "home"] },
  { market: "total", label: "Total", sides: ["over", "under"] },
] as const;

/**
 * The six main prices on one line, for the header once the full lines card
 * has scrolled away. Away comes before home, as on the card. The market name
 * sits beside its two prices, so the line stays one row tall. On a narrow
 * page the line scrolls sideways.
 */
export function StudioMainLinesStrip({ league, game }: { league: string; game: Game }) {
  return (
    <div className="@container">
      {/* mt-5 leaves room for the Best tag, which hangs off the chip's top edge, so it clears the shortcuts. */}
      <SideScroller className="flex items-end gap-x-5 pb-1.5">
        {MARKETS.map(({ market, label, sides }) => (
          <div key={market} className="mt-5 flex shrink-0 items-center gap-1.5">
            <span className={fieldLabel}>{label}</span>
            {sides.map((side) => (
              <div key={side} className="w-40">
                <SlateOddsCell league={league} game={game} market={market} side={side} layout="chip" look={studioOddsLook} />
              </div>
            ))}
          </div>
        ))}
      </SideScroller>
    </div>
  );
}
