import type { ResearchLinks } from "@/lib/routes";
import { leaderWindowRecord, type LeaderWindow } from "../leaders";
import type { LeaderBoardRow } from "../studio/leaderBoard";
import { pickStandOuts, type StandOut, type StandOutTone } from "./standOut";
import { standOutTargets } from "./targets";
import { sampleRecord, samplePhrase } from "./wording";

/** The run a leader's recent form is judged on, and how many misses in it make a leader a worry. */
export const RECENT_RUN = 5;
export const COOLING_MISSES = 3;

/** A leader's last five as a run: every one a hit is good, three misses or more is bad. Null when the run says neither, or is shorter than five. */
export function recentRun(lastFive: readonly boolean[]): { made: number; misses: number; tone: StandOutTone } | null {
  if (lastFive.length < RECENT_RUN) return null;
  const misses = lastFive.filter((hit) => !hit).length;
  if (misses === 0) return { made: RECENT_RUN, misses, tone: "good" };
  return misses >= COOLING_MISSES ? { made: RECENT_RUN - misses, misses, tone: "bad" } : null;
}

export function leaderHref({ target }: Pick<LeaderBoardRow, "target">, links: ResearchLinks): string {
  return target.kind === "player" ? links.player(target.playerId, target.stat) : links.game(target.gameId, "odds");
}

/**
 * Either design's Leaders board, for the rows on screen in their board order:
 * props that also hit in every one of their last five, and props whose window
 * rate hides a recent slide. The text names the prop, the run, and the record
 * in the board's window, unless that window is the run itself.
 */
export function leaderStandOuts(ranked: readonly LeaderBoardRow[], window: LeaderWindow, links: ResearchLinks): StandOut[] {
  const perfect: StandOut[] = [];
  const cooling: { item: StandOut; misses: number; rank: number }[] = [];

  ranked.forEach((row, rank) => {
    const run = recentRun(row.lastFive);
    if (!run) return;
    const record = window === "l5" ? null : leaderWindowRecord(row, window);
    const parts = [row.propLabel, sampleRecord(run.made, RECENT_RUN, samplePhrase("l5"))];
    if (record) parts.push(sampleRecord(record.hits, record.sample, samplePhrase(window, record.sample)));
    const item: StandOut = {
      id: row.id,
      tone: run.tone,
      subject: row.name,
      figure: `${run.made}/${RECENT_RUN}`,
      text: parts.join(" · "),
      href: leaderHref(row, links),
      targets: [standOutTargets.leader(row.id)],
    };
    if (run.tone === "good") perfect.push(item);
    else cooling.push({ item, misses: run.misses, rank });
  });

  return pickStandOuts([perfect, cooling.sort((a, b) => b.misses - a.misses || a.rank - b.rank).map(({ item }) => item)]);
}
