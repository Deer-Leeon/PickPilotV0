import type { BookId, StatId } from "@/data/types";
import type { PropSide } from "./hitRate";
import { isPickem } from "./propBooks";
import { formatStatValue, isYesNo, STAT_FAMILIES } from "./stats";

export interface WordedLine {
  stat: StatId;
  line: number;
  milestone?: boolean;
  book?: BookId | null;
}

/** "Over", "More" on a pick'em site, "Yes" on a yes or no and a milestone. */
export function sideWord({ stat, book, milestone }: Pick<WordedLine, "stat" | "book" | "milestone">, side: PropSide): string {
  if (isYesNo(stat) || milestone) return side === "over" ? "Yes" : "No";
  if (isPickem(book)) return side === "over" ? "More" : "Less";
  return side === "over" ? "Over" : "Under";
}

/** "24.5", "35.15", or "2+" for a milestone. */
export function lineNumber({ line, milestone }: Pick<WordedLine, "line" | "milestone">): string {
  return milestone ? `${Math.ceil(line)}+` : formatStatValue(line);
}

/** "24.5 PTS", "2+ 1Q REB", "DD". */
export function lineLabel(prop: WordedLine): string {
  const short = STAT_FAMILIES[prop.stat].shortLabel;
  return isYesNo(prop.stat) ? short : `${lineNumber(prop)} ${short}`;
}

/** "Over 24.5 PTS", "2+ 1Q REB", "Double-double". */
export function pickLabel(prop: WordedLine, side: PropSide = "over"): string {
  if (isYesNo(prop.stat)) return side === "over" ? STAT_FAMILIES[prop.stat].label : `No ${STAT_FAMILIES[prop.stat].label.toLowerCase()}`;
  return prop.milestone ? lineLabel(prop) : `${sideWord(prop, side)} ${lineLabel(prop)}`;
}

/** "OVER", "MORE", "YES", "2+". */
export function pickShort(prop: WordedLine, side: PropSide = "over"): string {
  return prop.milestone ? lineNumber(prop) : sideWord(prop, side).toUpperCase();
}

/** "In 6 of 10". */
export function yesNoRate(hits: number, total: number): string {
  return total === 0 ? "No matching games" : `In ${hits} of ${total}`;
}

/** A posted prop as the wording reads it. */
export function worded(prop: { stat: StatId; line: number; milestone?: boolean; over: { book: BookId } }): WordedLine {
  return { stat: prop.stat, line: prop.line, milestone: prop.milestone, book: prop.over.book };
}

/** "Over in 6 of 10", or "In 6 of 10" on a yes or no and a milestone. */
export function hitCount(prop: WordedLine, hits: number, total: number): string {
  if (total === 0 || isYesNo(prop.stat) || prop.milestone) return yesNoRate(hits, total);
  return `${sideWord(prop, "over")} in ${hits} of ${total}`;
}

/** What a screen reader hears for a side: "over 24.5 PTS", "double-double yes". */
export function spokenSide(prop: WordedLine, side: PropSide): string {
  if (isYesNo(prop.stat)) return `${STAT_FAMILIES[prop.stat].label.toLowerCase()} ${sideWord(prop, side).toLowerCase()}`;
  return prop.milestone ? lineLabel(prop) : `${sideWord(prop, side).toLowerCase()} ${lineLabel(prop)}`;
}

/** A board row's line, or null without one. */
export function rowLineLabel({ stat, line, milestone }: { stat: StatId | null; line: number | null; milestone?: boolean }): string | null {
  return stat !== null && line !== null ? lineLabel({ stat, line, milestone }) : null;
}

/** Whether a saved `pickLabel` names a milestone. */
export function isMilestoneLabel(label: string): boolean {
  return /^\d+\+ /.test(label);
}
