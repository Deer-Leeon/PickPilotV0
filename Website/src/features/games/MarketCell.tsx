"use client";

import { BookBadge } from "@/components/media/BookBadge";
import { oddsPrice } from "@/components/research/PriceButton";
import type { MarketSide } from "@/data/types";
import type { SlipLeg } from "@/features/slip/slipStore";
import { SlipPriceButton } from "@/features/slip/SlipPriceButton";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

interface MarketCellProps {
  /** Main figure: "+4.5", "+164", "O 224.5". */
  primary: string;
  /** Before the book on the second line: the price, or "ML" for moneylines. */
  secondary: string;
  /** The market side the cell shows: its book and whether the data marks it best. */
  side: MarketSide;
  leg: SlipLeg;
}

/** One odds cell on a game card. Pressing it saves the pick to the research slip. */
export function MarketCell({ primary, secondary, side, leg }: MarketCellProps) {
  return (
    <SlipPriceButton
      leg={leg}
      best={side.isBest}
      check="corner"
      // The top padding keeps the figure clear of the Best tag on the top edge.
      className="flex h-13 w-full select-none flex-col items-center justify-center gap-1 rounded-lg px-1 pt-2"
      {...flashKey(standOutTargets.offer(leg.id))}
    >
      <span className="whitespace-nowrap font-mono text-caption font-semibold leading-tight tracking-tight sm:text-label sm:tracking-normal">{primary}</span>
      <span className="flex items-center gap-1 whitespace-nowrap font-mono text-caption leading-none">
        <span className={oddsPrice}>{secondary}</span>
        <BookBadge book={side.book} />
      </span>
    </SlipPriceButton>
  );
}
