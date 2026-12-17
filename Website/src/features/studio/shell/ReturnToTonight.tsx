"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { slateJump } from "@/lib/slateDate";
import { useStampStudio } from "../studioParams";
import { nightHref } from "./StudioDateMenu";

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
  const pathname = usePathname();
  const teamId = useSearchParams().get("team");
  const stamp = useStampStudio();
  const jump = slateJump(dates, selectedDate);
  if (!jump) return null;
  const tonight = jump.label === "Tonight";
  const league = pathname.split("/")[1] ?? "";
  const today = dates.find((entry) => entry.isToday)?.date ?? null;
  const href = stamp(nightHref(pathname, league, today !== null && jump.date === today ? undefined : jump.date, teamId));
  return (
    <a
      href={href}
      aria-label={tonight ? "Back to tonight" : `Go to ${jump.label}`}
      onClick={(event) => openPlayerClick(event, () => onSelectDate(jump.date))}
      className={cn(
        "tap-target shrink-0 py-1.5 text-body font-semibold whitespace-nowrap transition-colors",
        quiet
          ? "rounded-lg px-2 text-fg-soft hover:bg-raised hover:text-fg active:bg-raised"
          : "rounded-full bg-selected px-3 text-selected-fg hover:bg-selected active:bg-selected",
        className,
      )}
    >
      {jump.label}
    </a>
  );
}
