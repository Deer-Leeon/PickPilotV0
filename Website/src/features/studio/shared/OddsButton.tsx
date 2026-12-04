"use client";

import type { ReactNode } from "react";
import { PriceButton } from "@/components/research/PriceButton";
import type { PriceLook } from "@/components/research/prop/PropSides";
import type { SlateCellLook } from "@/components/research/SlateOddsCell";
import { cn } from "@/lib/cn";

const ODDS_TILE = "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-body";

/** Studio's tile for the shared slate price cell. */
export const studioOddsLook: SlateCellLook = { tile: ODDS_TILE, empty: "rounded-lg bg-inset" };

/** Studio's tile for the shared prop prices. */
export const STUDIO_PRICE_LOOK: PriceLook = { tile: ODDS_TILE };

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
