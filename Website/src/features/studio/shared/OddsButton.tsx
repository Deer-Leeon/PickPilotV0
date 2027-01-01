"use client";

import type { ReactNode } from "react";
import { PriceButton } from "@/components/research/PriceButton";
import type { PriceLook } from "@/components/research/prop/PropSides";
import type { SlateCellLook } from "@/components/research/SlateOddsCell";
import { cn } from "@/lib/cn";

const ODDS_TILE = "inline-flex items-center justify-center rounded-lg px-3 py-2 text-body";

/** Studio's tile for the shared slate price cell: the line over the price, nothing else. */
export const studioOddsLook: SlateCellLook = { tile: ODDS_TILE, empty: "mx-auto block h-12 w-full max-w-23 rounded-lg bg-inset", plain: true };

/**
 * The matchup card is already raised, so a price uses the page colour: still
 * its own box, only a step apart from the card.
 */
export const studioCardOddsLook: SlateCellLook = {
  tile: ODDS_TILE,
  rest: "bg-card text-fg hover:bg-active active:bg-active",
  empty: "block h-full min-h-12 w-full rounded-lg bg-card",
  plain: true,
};

/** The chosen game on the map. Short prices, so the card covers less of the drawing. */
export const studioMapOddsLook: SlateCellLook = {
  tile: "inline-flex items-center justify-center rounded-md px-1.5 py-1 text-caption",
  empty: "block h-7 w-full rounded-md bg-inset",
  plain: true,
  compact: true,
};

/** Studio's tile for the shared prop prices: the price alone, with no book mark. */
export const STUDIO_PRICE_LOOK: PriceLook = { tile: ODDS_TILE, books: false };

/** The same on the NBA Players chart, with Over in green and Under in red. */
export const STUDIO_TINTED_PRICE_LOOK: PriceLook = { ...STUDIO_PRICE_LOOK, tinted: true };

/** Studio's price: a raised tile with the line and price in one row. The saved fill, check and Best tag come from PriceButton. */
export function OddsButton({
  className,
  checkClassName,
  ...props
}: {
  saved: boolean;
  onToggle: () => void;
  /** Read by screen readers, e.g. "Knicks +4.5 at -108". */
  label?: string;
  /** The data marks this price as the best line. */
  best?: boolean;
  children: ReactNode;
  className?: string;
  /** Where the saved check sits, for a cell that has no room for it in line. */
  checkClassName?: string;
  "data-flash"?: string;
}) {
  return (
    <PriceButton
      {...props}
      className={cn(ODDS_TILE, className)}
      checkClassName={cn("size-3.5 shrink-0", checkClassName)}
    />
  );
}
