import { formatAverage } from "@/lib/format";
import { yesNoRate } from "../propWording";
import { isYesNo, STAT_FAMILIES, statNoun } from "../stats";
import { boardValues } from "./boardSample";
import { BOARD_SAMPLE, type BoardRow } from "./playerBoard";

export interface UnlinedForm {
  /** "18.4 PTS avg" or "DD in 6 of 10". */
  text: string;
  spoken: string;
}

/** What a row without a line shows: his last-10 average, or how often a yes or no hit. */
export function unlinedForm({ stat, line, log, more }: Pick<BoardRow, "stat" | "line" | "log" | "more">): UnlinedForm | null {
  if (line !== null || stat === null || !log) return null;
  const values = boardValues(log, more, stat, BOARD_SAMPLE);
  if (values.length === 0) return null;
  const short = STAT_FAMILIES[stat].shortLabel;
  const games = `last ${values.length} ${values.length === 1 ? "game" : "games"}`;
  if (isYesNo(stat)) {
    const rate = yesNoRate(values.filter((value) => value > 0).length, values.length);
    return { text: `${short} ${rate.toLowerCase()}`, spoken: `${STAT_FAMILIES[stat].label} ${rate.toLowerCase()} games, no line posted` };
  }
  const average = formatAverage(values.reduce((sum, value) => sum + value, 0) / values.length);
  return { text: `${average} ${short} avg`, spoken: `Averaged ${average} ${statNoun(stat)} over the ${games}, no line posted` };
}
