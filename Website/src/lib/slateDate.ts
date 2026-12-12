import type { SlateDate } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";

/** The calendar day in Eastern time, as `YYYY-MM-DD`. Tip times use the same zone. */
export function easternSlateDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** The date a slate opens on: today when it has games, otherwise the next night that does. */
export function defaultSlateDate(dates: readonly SlateDate[]): string {
  return dates.find((entry) => entry.isToday)?.date ?? dates[0]?.date ?? "";
}

/**
 * The night to return to, when the page is on another night.
 * That night is today, or the next night with games when today has none.
 * Null when the page is already there.
 */
export function returnToSlate(dates: readonly SlateDate[], selected: string): string | null {
  const tonight = dates.find((entry) => entry.isToday)?.date;
  if (!tonight || tonight === selected) return null;
  return tonight;
}

/** Where the jump goes, and the words on it: "Tonight" only when that night is today. */
export function slateJump(dates: readonly SlateDate[], selected: string): { date: string; label: string } | null {
  const current = dates.find((entry) => entry.isToday);
  if (!current || current.date === selected) return null;
  return { date: current.date, label: current.live ? "Tonight" : formatWeekdayDate(current.date) };
}
