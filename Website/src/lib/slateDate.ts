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

/** Whole days since 1970-01-01 for a `YYYY-MM-DD` date, so two dates can be subtracted. */
export function dayNumber(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1) / 86_400_000);
}

/** The `YYYY-MM-DD` date `days` after `iso`. A negative count goes back. */
export function shiftDay(iso: string, days: number): string {
  return new Date((dayNumber(iso) + days) * 86_400_000).toISOString().slice(0, 10);
}

/** The date a slate opens on: today when it has games, otherwise the next night that does. */
export function defaultSlateDate(dates: readonly SlateDate[]): string {
  return dates.find((entry) => entry.isToday)?.date ?? dates[0]?.date ?? "";
}

/**
 * The night a Players address asks for. The date wins. A named game fills in
 * when the date is left out, so a link from a matchup opens the night those
 * clubs play.
 */
export function playerNightRequest(date?: string, gameDate?: string): string | undefined {
  return date || gameDate || undefined;
}

/**
 * The night of a named game. The same clubs can meet more than once, so the
 * id alone is not enough: tonight if they play tonight, otherwise the next
 * meeting, otherwise the last one.
 */
export function nightForGameId(
  games: readonly { id: string; date: string; startsAt: string }[],
  gameId: string,
  today: string,
): string | undefined {
  const mine = games.filter((game) => game.id === gameId);
  if (mine.length === 0) return undefined;
  const onToday = mine.find((game) => game.date === today);
  if (onToday) return onToday.date;
  const byTip = (a: { date: string; startsAt: string }, b: { date: string; startsAt: string }) =>
    a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt);
  const upcoming = mine.filter((game) => game.date > today).sort(byTip)[0];
  if (upcoming) return upcoming.date;
  return [...mine].sort((a, b) => byTip(b, a))[0]?.date;
}

/**
 * The Players page. The menu and the night it opens on are the saved nights
 * that have a roster. A bare address, or a request for any other night, opens
 * tonight when it has one, otherwise the next night that does, otherwise the
 * latest one before it.
 */
export function playerSlate(
  dates: readonly SlateDate[],
  populated: ReadonlySet<string>,
  requested?: string,
): { dates: SlateDate[]; date: string; today: string } {
  const available = dates.filter((entry) => populated.has(entry.date));
  if (available.length === 0) {
    const today = defaultSlateDate(dates);
    const date = requested && dates.some((entry) => entry.date === requested) ? requested : today;
    return { dates: [...dates], date, today };
  }
  const slate = defaultSlateDate(dates);
  const current = (available.find((entry) => entry.date >= slate) ?? available[available.length - 1]!).date;
  const shown = available.map((entry) => ({ ...entry, isToday: entry.date === current }));
  const date = requested && populated.has(requested) ? requested : current;
  return { dates: shown, date, today: current };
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
