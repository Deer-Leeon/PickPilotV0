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
 * The six main prices in one slim row, for the header once the full lines
 * card has scrolled away. Away comes before home, as on the card. On a
 * phone the row scrolls sideways.
 */
export function StudioMainLinesStrip({ league, game }: { league: string; game: Game }) {
  return (
    <div className="@container">
      <SideScroller className="flex gap-3 pt-1 pb-2 @3xl:grid @3xl:grid-cols-3 @3xl:overflow-visible">
        {MARKETS.map(({ market, label, sides }) => (
          <div key={market} className="w-56 shrink-0 @3xl:w-auto">
            <p className={fieldLabel}>{label}</p>
            {/* Room over the chips for the Best tag on their top edge. */}
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {sides.map((side) => (
                <SlateOddsCell key={side} league={league} game={game} market={market} side={side} layout="chip" look={studioOddsLook} />
              ))}
            </div>
          </div>
        ))}
      </SideScroller>
    </div>
  );
}
