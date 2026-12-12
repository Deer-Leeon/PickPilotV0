import type { PlayerGameLogEntry, StatId } from "@/data/types";
import { lastName } from "@/lib/format";
import { average, takeSample } from "../sample";
import { getStatValue, hasAverage, statNoun } from "../stats";
import { formSwing, type FormSwing, type StandOutTone } from "./standOut";

/**
 * The numbers behind the player findings. Each page writes its own sentence
 * around them; the judgement stays the same.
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

/** A teammate the absence line can name. */
export interface AbsenceTeammate {
  id: string;
  playerName: string;
}

/**
 * One line under the player: his average in the games this teammate missed,
 * against his average in the games they played together.
 */
export interface TeammateAbsence {
  id: string;
  /** Last name, as the reading names him. */
  name: string;
  /** Games the teammate missed. */
  games: number;
  without: number;
  together: number;
  /** The market in words: "rebounds", "points + assists". */
  noun: string;
  /** Set when the two averages are far enough apart to call. Null when they are close. */
  tone: StandOutTone | null;
}

/**
 * One reading per teammate who is out, in the order given. A teammate needs
 * games on both sides. A small move is still returned, with no tone. A stat
 * with no average, such as a double-double, returns nothing.
 */
export function teammateAbsences(gameLog: readonly PlayerGameLogEntry[], stat: StatId, teammates: readonly AbsenceTeammate[]): TeammateAbsence[] {
  if (!hasAverage(stat)) return [];
  const lines: TeammateAbsence[] = [];
  for (const teammate of teammates) {
    const without = gameLog.filter((game) => game.teammatesOut.includes(teammate.id)).map((game) => getStatValue(game, stat));
    const withHim = gameLog.filter((game) => !game.teammatesOut.includes(teammate.id)).map((game) => getStatValue(game, stat));
    if (without.length < MIN_SPLIT_GAMES || withHim.length < MIN_SPLIT_GAMES) continue;
    const apart = average(without);
    const together = average(withHim);
    if (apart === null || together === null) continue;
    lines.push({
      id: teammate.id,
      name: lastName(teammate.playerName),
      games: without.length,
      without: apart,
      together,
      noun: statNoun(stat),
      tone: formSwing(apart, together)?.tone ?? null,
    });
  }
  return lines;
}
