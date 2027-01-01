/**
 * Display formatting. Everything here is deterministic: no locale or
 * time-zone lookups that could differ between the server and the browser.
 */

import type { SlateDate } from "@/data/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseIsoDate(isoDate: string): { year: number; month: number; day: number } {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return { year, month, day };
}

/** "2026-10-22" -> "10/22" */
export function formatShortDate(isoDate: string): string {
  const { month, day } = parseIsoDate(isoDate);
  return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
}

/** "2026-11-24" -> month "Nov" over day "24", for a chart that stacks them. */
export function formatMonthDay(isoDate: string): { month: string; day: string } {
  const { month, day } = parseIsoDate(isoDate);
  return { month: MONTHS[month - 1] ?? "", day: String(day) };
}

/** "2026-11-14" -> "Sat" */
export function formatWeekday(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? "";
}

/** "2026-11-14" -> "Sat Nov 14" */
export function formatWeekdayDate(isoDate: string): string {
  const { month, day } = parseIsoDate(isoDate);
  return `${formatWeekday(isoDate)} ${MONTHS[month - 1]} ${day}`;
}

/** A night of the slate in a date menu: "Tonight" only for today, otherwise "Sat Nov 14". */
export function formatSlateDate(entry: SlateDate): string {
  return entry.live ? "Tonight" : formatWeekdayDate(entry.date);
}

/** The quieter line under a night in a date menu: "6 games". */
export function formatGameCount(entry: Pick<SlateDate, "gameCount">): string {
  return `${entry.gameCount} ${entry.gameCount === 1 ? "game" : "games"}`;
}

const easternTime = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/New_York",
});

/** ISO timestamp -> "7:30 PM ET". Tip times are always shown in Eastern. */
export function formatTipTime(isoTimestamp: string): string {
  return `${easternTime.format(new Date(isoTimestamp))} ET`;
}

/** 1.7 -> "+1.7", -0.4 -> "-0.4", 0 -> "0.0" */
export function formatSigned(value: number, digits = 1): string {
  const fixed = value.toFixed(digits);
  return value > 0 ? `+${fixed}` : fixed;
}

export function formatRecord(record: { wins: number; losses: number }): string {
  return `${record.wins}-${record.losses}`;
}

/** { side: "W", length: 3 } -> "W3" */
export function formatStreak(streak: { side: "W" | "L"; length: number }): string {
  return `${streak.side}${streak.length}`;
}

/** Standings percentage: 0.72 -> ".720", 1 -> "1.000" */
export function formatWinPct(pct: number): string {
  const fixed = pct.toFixed(3);
  return fixed.startsWith("0") ? fixed.slice(1) : fixed;
}

/** Games behind the leader: 0 -> "—" (the leader), 2.5 -> "2.5", 3 -> "3" */
export function formatGamesBehind(games: number): string {
  if (games === 0) return "—";
  return Number.isInteger(games) ? String(games) : games.toFixed(1);
}

/** 8.1 -> "8.1", 12 -> "12.0" */
export function formatAverage(value: number): string {
  return value.toFixed(1);
}

/** "NYK @ BOS", with an AP rank before a ranked club and "vs" at a neutral site. */
export function formatMatchup(game: {
  away: { team: { abbr: string }; rank?: number | null };
  home: { team: { abbr: string }; rank?: number | null };
  neutral?: boolean;
}): string {
  const side = (entry: { team: { abbr: string }; rank?: number | null }) =>
    entry.rank != null ? `${entry.rank} ${entry.team.abbr}` : entry.team.abbr;
  return `${side(game.away)} ${game.neutral === true ? "vs" : "@"} ${side(game.home)}`;
}

/** 1 -> "1st", 2 -> "2nd", 3 -> "3rd", 11 -> "11th". Null for anything that is not a rank. */
export function formatOrdinal(rank: number): string | null {
  if (!Number.isInteger(rank) || rank < 1) return null;
  const mod100 = rank % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rank}th`;
  switch (rank % 10) {
    case 1:
      return `${rank}st`;
    case 2:
      return `${rank}nd`;
    case 3:
      return `${rank}rd`;
    default:
      return `${rank}th`;
  }
}

/** Whole-number percentage: 0.667 -> "67%" */
export function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

/** "Jayson Tatum" -> "Tatum", "Karl-Anthony Towns" -> "Towns", "Dereck Lively II" -> "Lively" */
export function lastName(fullName: string): string {
  const parts = fullName.split(" ").filter((p) => !/^(Jr\.|Sr\.|II|III|IV)$/.test(p));
  return parts[parts.length - 1] ?? fullName;
}

/** "Kristaps Porzingis" -> "K. Porzingis" */
export function shortName(fullName: string): string {
  const [first] = fullName.split(" ");
  return `${first.charAt(0)}. ${lastName(fullName)}`;
}

/** "Jayson Tatum" -> "JT" */
export function initials(fullName: string): string {
  const parts = fullName.split(/[\s-]+/).filter(Boolean);
  const first = parts[0]?.charAt(0) ?? "";
  const last = lastName(fullName).charAt(0);
  return `${first}${last}`.toUpperCase();
}
