import type { Game, GameRosters, InjuryReportEntry, InjuryStatus } from "@/data/types";
import { INJURY_STATUS_LABELS, isGLeague, reportDate, shortInjuryReason } from "./availability";

export type InjuryTone = "warn" | "bad";

/** The order a count of marks lists its tones in. */
export const INJURY_TONES: readonly InjuryTone[] = ["warn", "bad"];

/** The statuses that put a mark beside a player, and the tone of each. Any other status has none. */
const MARK_TONES: Partial<Record<InjuryStatus, InjuryTone>> = {
  OUT: "bad",
  DOUBTFUL: "warn",
  QUESTIONABLE: "warn",
};

/** What the mark beside a player says. */
export interface InjuryMark {
  status: InjuryStatus;
  label: string;
  /** The short reason. Null when the report gives none. */
  reason: string | null;
  tone: InjuryTone;
  /** "Questionable: Right Ankle Sprain" */
  spoken: string;
  /** The official line puts him in the G League. */
  gLeague: boolean;
  /** His minutes per game, which place him among other marked players. Null before he has played. */
  minutes: number | null;
}

type MarkGame = Pick<Game, "date" | "status">;
type MarkEntry = Pick<InjuryReportEntry, "status" | "injury"> & { minutes?: number | null };

const NO_REASON = /^(?:no detail listed|n\/?a|[\s\-–—.]*)$/i;

function reasonOf(description: string): string | null {
  const reason = shortInjuryReason(description)?.trim();
  return !reason || NO_REASON.test(reason) ? null : reason;
}

/** Whether a status ever puts a mark beside a player. */
export function hasMark(status: InjuryStatus): boolean {
  return MARK_TONES[status] !== undefined;
}

/** Whether this entry marks its player in this game. An official line speaks for the date it was filed for. */
export function isMarked(entry: MarkEntry, game: MarkGame): boolean {
  if (game.status !== "scheduled" || !hasMark(entry.status)) return false;
  const filed = reportDate(entry.injury);
  return filed === null || filed === game.date;
}

/** The mark an entry puts beside its player in this game, or null. */
export function injuryMark(entry: MarkEntry, game: MarkGame): InjuryMark | null {
  const tone = MARK_TONES[entry.status];
  if (!tone || !isMarked(entry, game)) return null;
  const label = INJURY_STATUS_LABELS[entry.status];
  const reason = reasonOf(entry.injury);
  return { status: entry.status, label, reason, tone, spoken: reason ? `${label}: ${reason}` : label, gLeague: isGLeague(entry.injury), minutes: entry.minutes ?? null };
}

/** Every mark in one game, by player id. An entry without an id marks nobody. */
export function gameMarks(game: MarkGame, rosters: GameRosters<unknown>): Map<string, InjuryMark> {
  const marks = new Map<string, InjuryMark>();
  for (const entry of [...rosters.away.injuries, ...rosters.home.injuries]) {
    if (!entry.playerId) continue;
    const mark = injuryMark(entry, game);
    if (mark) marks.set(entry.playerId, mark);
  }
  return marks;
}

/** Whether the mark rules its player out. */
export function isOut(mark: Pick<InjuryMark, "status"> | null | undefined): boolean {
  return mark?.status === "OUT";
}

type Placed = Pick<InjuryMark, "status" | "gLeague" | "minutes"> | null | undefined;

/** 0 for a player who may still play, 1 for one ruled out, 2 for one in the G League. */
function tierOf(mark: Placed): number {
  if (!mark) return 0;
  return mark.gLeague ? 2 : isOut(mark) ? 1 : 0;
}

/** Players who may still play first, then those ruled out, then the G League. Inside each, most minutes first and no games last. */
export function byMark(a: Placed, b: Placed): number {
  const tier = tierOf(a) - tierOf(b);
  if (tier !== 0) return tier;
  const [x, y] = [a?.minutes ?? null, b?.minutes ?? null];
  if (x === y) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  return y - x;
}

/**
 * Players without a line in the order of `byMark`. Those who may still play
 * keep the order given, and with `keep` every tier does, as under a chosen sort.
 */
export function orderUnlined<T extends { injury?: InjuryMark }>(rows: readonly T[], keep = false): T[] {
  return [...rows].sort((a, b) => {
    const tier = tierOf(a.injury) - tierOf(b.injury);
    return tier !== 0 || keep || tierOf(a.injury) === 0 ? tier : byMark(a.injury, b.injury);
  });
}
