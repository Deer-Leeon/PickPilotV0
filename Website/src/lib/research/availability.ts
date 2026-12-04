import type { InjuryReportEntry, InjuryStatus } from "@/data/types";

/** The players ruled out of tonight's game. Doubtful and questionable players may still play. */
export function ruledOut(entries: readonly InjuryReportEntry[]): InjuryReportEntry[] {
  return entries.filter((entry) => entry.status === "OUT");
}

/**
 * For a line with room for one name: the first player ruled out, and how
 * many more are out after them. Null when nobody is ruled out.
 */
export function outSummary(entries: readonly InjuryReportEntry[]): { named: InjuryReportEntry; more: number } | null {
  const [named, ...rest] = ruledOut(entries);
  return named ? { named, more: rest.length } : null;
}

/** Each status in words, as a reader would say it. */
export const INJURY_STATUS_LABELS: Record<InjuryStatus, string> = {
  OUT: "Out",
  DOUBTFUL: "Doubtful",
  QUESTIONABLE: "Questionable",
  PROBABLE: "Probable",
};

const LEAST_LIKELY_TO_PLAY: readonly InjuryStatus[] = ["OUT", "DOUBTFUL", "QUESTIONABLE", "PROBABLE"];

/** A report with the players ruled out first, then the least likely to play. Report order holds within a status. */
export function byAvailability(entries: readonly InjuryReportEntry[]): InjuryReportEntry[] {
  return [...entries].sort((a, b) => LEAST_LIKELY_TO_PLAY.indexOf(a.status) - LEAST_LIKELY_TO_PLAY.indexOf(b.status));
}
