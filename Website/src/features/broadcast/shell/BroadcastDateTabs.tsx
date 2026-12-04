"use client";

import type { SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatWeekdayDate } from "@/lib/format";

/** The slate's dates in the header. The chosen one carries the tab underline. */
export function BroadcastDateTabs({ dates, selectedDate, onSelectDate }: { dates: readonly SlateDate[]; selectedDate?: string; onSelectDate?: (date: string) => void }) {
  return (
    <>
      {dates.map((entry) => {
        const selected = entry.date === selectedDate;
        return (
          <button
            key={entry.date}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelectDate?.(entry.date)}
            className={cn(
              "shrink-0 border-b-2 pb-1 text-label transition",
              selected ? "border-indicator font-semibold text-fg" : "border-transparent text-fg-muted hover:text-fg",
            )}
          >
            {entry.isToday ? "Today" : formatWeekdayDate(entry.date)}
          </button>
        );
      })}
    </>
  );
}
