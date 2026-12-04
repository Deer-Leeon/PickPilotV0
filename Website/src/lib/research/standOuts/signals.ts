import type { PlayerGameLogEntry, StatId } from "@/data/types";
import { average, takeSample } from "../sample";
import { getStatValue } from "../stats";
import { formSwing, type FormSwing } from "./standOut";

/**
 * The numbers behind the player findings both designs show. Each design
 * writes its own sentence around them; the judgement stays the same.
 */

/** A split needs at least this many games on each side before the two are compared. */
export const MIN_SPLIT_GAMES = 2;

export interface FormReading {
  recent: number;
  season: number;
  swing: FormSwing;
}

/** The last five against the whole log, when far enough apart to call. A log of five or fewer has no season to compare with. */
export function recentForm(values: readonly number[]): FormReading | null {
  if (values.length <= 5) return null;
  const recent = average(takeSample(values, "l5"));
  const season = average(values);
  const swing = formSwing(recent, season);
  return swing && recent !== null && season !== null ? { recent, season, swing } : null;
}

export interface TeammateSplit {
  /** Mean in the games the teammate missed. */
  without: number;
  withoutGames: number;
  /** Mean in the games he played. */
  together: number;
  togetherGames: number;
  swing: FormSwing;
}

/** How the player has done in the games a teammate missed against the games he played, when far enough apart to call. */
export function teammateSplit(gameLog: readonly PlayerGameLogEntry[], stat: StatId, teammateId: string): TeammateSplit | null {
  const without = gameLog.filter((game) => game.teammatesOut.includes(teammateId)).map((game) => getStatValue(game, stat));
  const withHim = gameLog.filter((game) => !game.teammatesOut.includes(teammateId)).map((game) => getStatValue(game, stat));
  if (without.length < MIN_SPLIT_GAMES || withHim.length < MIN_SPLIT_GAMES) return null;
  const apart = average(without);
  const together = average(withHim);
  const swing = formSwing(apart, together);
  if (!swing || apart === null || together === null) return null;
  return { without: apart, withoutGames: without.length, together, togetherGames: withHim.length, swing };
}
