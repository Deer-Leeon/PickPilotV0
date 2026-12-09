"use client";

import type { ReactNode } from "react";
import { CheckIcon } from "@/components/shell/icons";
import { cn } from "@/lib/cn";
import { BestTag } from "./BestTag";

/** Where the saved check sits: in line with the figures, in the top-right corner, or nowhere when the fill must say it alone. */
export type PriceCheck = "inline" | "corner" | "none";

const CHECK_CLASS: Record<PriceCheck, string> = {
  inline: "size-3.5 shrink-0",
  corner: "absolute top-1 right-1 size-3",
  none: "hidden",
};

/**
 * A price that can be saved to the research slip, in either design. Saved,
 * it takes the design's saved fill and a check, so "saved" never looks like
 * a selected tab or the green best line. The best line carries a tag on its
 * top edge. Callers give the layout and the resting fill.
 */
export function PriceButton({
  saved,
  onToggle,
  label,
  best = false,
  rest = "bg-raised text-fg hover:bg-active active:bg-active",
  check = "inline",
  checkClassName,
  className,
  children,
  ...attributes
}: {
  saved: boolean;
  onToggle: () => void;
  /** Read by screen readers, e.g. "Knicks +4.5 at -108, FanDuel". */
  label?: string;
  /** The data marks this price as the best line. */
  best?: boolean;
  /** Fill and text colour when not saved. */
  rest?: string;
  check?: PriceCheck;
  /** Overrides where the check sits, for a layout the three placements do not cover. */
  checkClassName?: string;
  className?: string;
  children: ReactNode;
  "data-flash"?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={label && best ? `${label}, best line` : label}
      onClick={onToggle}
      className={cn("group relative tabular-nums transition-colors", saved ? "bg-saved text-saved-fg" : rest, className)}
      {...attributes}
    >
      {best ? <BestTag className="absolute -top-2 left-2" /> : null}
      {saved ? <CheckIcon className={checkClassName ?? CHECK_CLASS[check]} /> : null}
      {children}
    </button>
  );
}

/** The quieter part of a price button: the price after the line. */
export const oddsPrice = "text-fg-muted group-aria-pressed:text-saved-fg";
