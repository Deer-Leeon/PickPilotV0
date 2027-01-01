import type { MatchupSample, StatId, StatWindow } from "@/data/types";
import type { LeaderWindow } from "../leaders";
import type { SampleWindow } from "../sample";
import { pickLabel, type WordedLine } from "../propWording";

/**
 * Stand Outs say what every percentage and grade covers: the market and the
 * sample, as in "Over 28.5 PTS · 8 of 12 this season". Every page writes
 * its records through these, so a finding reads the same wherever it shows.
 */

type AnyWindow = StatWindow | SampleWindow | LeaderWindow | MatchupSample | "l15";

const WINDOW_GAMES = { l3: 3, l5: 5, l10: 10, l15: 15, l20: 20 } as const;

/**
 * "last 5", "last 10", "this season", "last season", "head to head".
 * `games` is how many games the window really holds, so a short log reads
 * "last 7", as the chart headline does.
 */
export function samplePhrase(window: AnyWindow, games?: number): string {
  if (window === "season") return "this season";
  if (window === "prior") return "last season";
  if (window === "h2h") return "head to head";
  return `last ${games ?? WINDOW_GAMES[window]}`;
}

/** "8 of 12 this season" */
export function sampleRecord(hits: number, total: number, phrase: string): string {
  return `${hits} of ${total} ${phrase}`;
}

/** "Over 28.5 PTS · 8 of 12 this season" */
export function overRecord(line: number, stat: StatId, hits: number, total: number, phrase: string, how: Pick<WordedLine, "milestone" | "book"> = {}): string {
  return `${pickLabel({ stat, line, ...how })} · ${sampleRecord(hits, total, phrase)}`;
}
