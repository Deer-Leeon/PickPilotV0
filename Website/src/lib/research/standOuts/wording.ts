import type { StatId, StatWindow } from "@/data/types";
import type { LeaderWindow } from "../leaders";
import type { SampleWindow } from "../sample";
import { formatPropLine } from "../stats";

/**
 * Stand Outs say what every percentage and grade covers: the market and the
 * sample, as in "Over 28.5 PTS · 8 of 12 this season". Both designs write
 * their records through these, so a finding reads the same wherever it shows.
 */

type AnyWindow = StatWindow | SampleWindow | LeaderWindow;

const WINDOW_GAMES: Record<Exclude<AnyWindow, "season">, number> = { l3: 3, l5: 5, l10: 10 };

/**
 * "last 5", "last 10", "this season". `games` is how many games the window
 * really holds, so a short log reads "last 7", as the chart headline does.
 */
export function samplePhrase(window: AnyWindow, games?: number): string {
  if (window === "season") return "this season";
  return `last ${games ?? WINDOW_GAMES[window]}`;
}

/** "8 of 12 this season" */
export function sampleRecord(hits: number, total: number, phrase: string): string {
  return `${hits} of ${total} ${phrase}`;
}

/** "Over 28.5 PTS · 8 of 12 this season" */
export function overRecord(line: number, stat: StatId, hits: number, total: number, phrase: string): string {
  return `Over ${formatPropLine(line, stat)} · ${sampleRecord(hits, total, phrase)}`;
}
