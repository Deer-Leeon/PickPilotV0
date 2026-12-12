"use client";

import type { SlateDate } from "@/data/types";
import { slateJump } from "@/lib/slateDate";

/**
 * One click to today, or to the next night with games when today has none.
 * It sits apart from the date of the game on screen. Hidden when the page is already there.
 */
export function ReturnToTonight({
  dates,
  selectedDate,
  onSelectDate,
}: {
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const jump = slateJump(dates, selectedDate);
  if (!jump) return null;
  const tonight = jump.label === "Tonight";
  return (
    <button
      type="button"
      aria-label={tonight ? "Back to tonight" : `Go to ${jump.label}`}
      onClick={() => onSelectDate(jump.date)}
      className="tap-target shrink-0 rounded-full bg-selected px-3 py-1.5 text-body font-semibold whitespace-nowrap text-selected-fg transition-colors hover:bg-selected active:bg-selected"
    >
      {jump.label}
    </button>
  );
}
