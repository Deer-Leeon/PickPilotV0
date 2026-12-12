import type { SlateDate } from "@/data/types";

/** A full regular season is 30 teams times 82 games. */
const REGULAR_SEASON_GAMES = 1230;
/** A night this full is still the regular season, never a playoff night. */
const FULL_SLATE = 8;

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** One stretch of the date menu: a month inside a phase, or the play-in on its own. */
export interface SlateGroup {
  id: string;
  /** The phase this stretch belongs to. The list names it once, on the first stretch. */
  phase: string;
  /** The month, or "Play-in" when the stretch is the tournament. */
  label: string;
  /** The short name on the jump at the top of the menu. */
  short: string;
  dates: SlateDate[];
}

/** One phase in the date menu, and the month chips inside it. */
export interface SlatePhase {
  id: string;
  label: string;
  /** The heading a phase chip scrolls to. */
  groupId: string;
  months: { id: string; label: string }[];
}

/**
 * Nights for the date menu. Preseason is an early-October stretch before a
 * break of four days. The regular season runs through the night that completes
 * 1,230 games, and through any full slate after that. The play-in is the short
 * run of one- and two-game nights before the bracket's first bigger night.
 * Everything after that is the playoffs. Each phase is split by month.
 */
export function groupSlateDates(dates: readonly SlateDate[], regularSeasonGames = REGULAR_SEASON_GAMES): SlateGroup[] {
  const ordered = [...dates].sort((a, b) => a.date.localeCompare(b.date));
  const { preseason, rest } = splitPreseason(ordered);
  const regularEnd = lastRegularIndex(rest, regularSeasonGames);
  const regular = regularEnd < 0 ? [] : rest.slice(0, regularEnd + 1);
  const after = regularEnd < 0 ? rest : rest.slice(regularEnd + 1);
  const playInCount = playInLength(after);
  return [
    ...byMonth(preseason, "Preseason", "preseason", "Preseason"),
    ...byMonth(regular, "Regular season", "regular"),
    ...(playInCount > 0 ? [playInGroup(after.slice(0, playInCount))] : []),
    ...byMonth(after.slice(playInCount), "Playoffs", "playoffs", "Playoffs"),
  ];
}

function playInGroup(dates: SlateDate[]): SlateGroup {
  return { id: "play-in", phase: "Play-in", label: "Play-in", short: "Play-in", dates };
}

const PHASE_ID: Record<string, string> = {
  Preseason: "preseason",
  "Regular season": "regular",
  "Play-in": "play-in",
  Playoffs: "playoffs",
};

/** The phases in menu order, each with the months a second row of jumps can show. */
export function slatePhases(groups: readonly SlateGroup[]): SlatePhase[] {
  const phases: SlatePhase[] = [];
  for (const group of groups) {
    const id = PHASE_ID[group.phase] ?? group.phase;
    let phase = phases.at(-1);
    if (!phase || phase.id !== id) {
      phase = { id, label: group.phase, groupId: group.id, months: [] };
      phases.push(phase);
    }
    const month = Number(group.dates[0]?.date.slice(5, 7)) - 1;
    phase.months.push({ id: group.id, label: SHORT_MONTHS[month] ?? group.short });
  }
  return phases;
}

function byMonth(dates: readonly SlateDate[], phase: string, prefix: string, firstShort?: string): SlateGroup[] {
  const groups: SlateGroup[] = [];
  for (const entry of dates) {
    const id = `${prefix}-${entry.date.slice(0, 7)}`;
    const last = groups.at(-1);
    if (!last || last.id !== id) {
      const month = Number(entry.date.slice(5, 7)) - 1;
      const first = groups.length === 0;
      groups.push({
        id,
        phase,
        label: LONG_MONTHS[month] ?? "",
        short: first && firstShort ? firstShort : (SHORT_MONTHS[month] ?? ""),
        dates: [entry],
      });
    } else {
      last.dates.push(entry);
    }
  }
  return groups;
}

/**
 * Nights up to 18 October of the opening year, when a break of four days
 * separates them from the rest. A season that starts later has no preseason.
 */
function splitPreseason(dates: readonly SlateDate[]): { preseason: SlateDate[]; rest: SlateDate[] } {
  const first = dates[0];
  const openingYear = first && (first.date.slice(5, 7) === "09" || first.date.slice(5, 7) === "10") ? first.date.slice(0, 4) : null;
  if (!openingYear) return { preseason: [], rest: [...dates] };
  const limit = `${openingYear}-10-18`;
  for (let index = 0; index < dates.length - 1; index += 1) {
    const night = dates[index];
    const next = dates[index + 1];
    if (!night || !next || night.date > limit) break;
    if (dayNumber(next.date) - dayNumber(night.date) >= 4) {
      return { preseason: dates.slice(0, index + 1), rest: dates.slice(index + 1) };
    }
  }
  return { preseason: [], rest: [...dates] };
}

/** The last night of the regular season. A later full slate stays in it too. */
function lastRegularIndex(dates: readonly SlateDate[], target: number): number {
  if (dates.length === 0) return -1;
  let total = 0;
  let end = dates.length - 1;
  for (let index = 0; index < dates.length; index += 1) {
    total += dates[index]?.gameCount ?? 0;
    if (total >= target) {
      end = index;
      break;
    }
  }
  if (total < target) return dates.length - 1;
  while (end + 1 < dates.length && (dates[end + 1]?.gameCount ?? 0) >= FULL_SLATE) end += 1;
  return end;
}

/**
 * How many leading nights are the play-in. They are the one- and two-game
 * nights before the first night with three or more. No such night means the
 * rest of the schedule is the playoffs.
 */
function playInLength(dates: readonly SlateDate[]): number {
  const bracket = dates.findIndex((entry) => entry.gameCount >= 3);
  return bracket > 0 ? bracket : 0;
}

function dayNumber(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1) / 86_400_000);
}
