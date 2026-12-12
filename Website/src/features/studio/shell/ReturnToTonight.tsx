"use client";

import type { SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { slateJump } from "@/lib/slateDate";

/**
 * One click to today, or to the next night with games when today has none.
 * It sits apart from the date of the game on screen. Hidden when the page is already there.
 * `quiet` is the word alone, for the phone row, where a filled pill would crowd the game.
 */
export function ReturnToTonight({
  dates,
  selectedDate,
  onSelectDate,
  quiet = false,
  className,
}: {
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  quiet?: boolean;
  className?: string;
}) {
  const jump = slateJump(dates, selectedDate);
  if (!jump) return null;
  const tonight = jump.label === "Tonight";
  return (
    <button
      type="button"
      aria-label={tonight ? "Back to tonight" : `Go to ${jump.label}`}
      onClick={() => onSelectDate(jump.date)}
      className={cn(
        "tap-target shrink-0 py-1.5 text-body font-semibold whitespace-nowrap transition-colors",
        quiet
          ? "rounded-lg px-2 text-fg-soft hover:bg-raised hover:text-fg active:bg-raised"
          : "rounded-full bg-selected px-3 text-selected-fg hover:bg-selected active:bg-selected",
        className,
      )}
    >
      {jump.label}
    </button>
  );
}
