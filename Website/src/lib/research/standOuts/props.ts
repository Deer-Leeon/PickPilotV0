import type { RotationPlayer } from "@/data/types";
import { formatPercent } from "@/lib/format";
import type { ResearchLinks } from "@/lib/routes";
import { gradeRank, gradeTone, isTopGrade } from "../grades";
import { formatPropLine } from "../stats";
import { hitRateTone, type StandOut, type StandOutTone } from "./standOut";
import { standOutTargets } from "./targets";
import { overRecord, samplePhrase } from "./wording";

/**
 * Findings about players' featured props, shared by every page that lists
 * rotations. A prop's hit-rate finding and its grade finding share one id,
 * so a page that asks for both shows each prop once.
 */

export function propId(entry: RotationPlayer): string {
  return `prop:${entry.player.id}:${entry.featuredProp?.stat ?? "none"}`;
}

/** The player's own row where the page has one, otherwise their team's. */
export function propTargets({ player }: RotationPlayer): string[] {
  return [standOutTargets.player(player.id), standOutTargets.team(player.teamId)];
}

/** Top grades are good, D+ and below are bad, and a B or C says nothing either way. */
export function gradeStandOutTone(entry: RotationPlayer): StandOutTone | null {
  const grade = entry.featuredProp?.grade;
  if (!grade) return null;
  if (isTopGrade(grade)) return "good";
  return gradeTone(grade) === "bad" ? "bad" : null;
}

/**
 * Each player's featured prop, once: its season hit rate when that is clear,
 * with the grade added when the grade agrees, otherwise its grade when that
 * is at either end. Clear hit rates come first, furthest from even.
 */
export function featuredPropStandOuts(players: readonly RotationPlayer[], links: ResearchLinks): StandOut[] {
  const rated: { item: StandOut; distance: number; total: number }[] = [];
  const graded: { item: StandOut; rank: number }[] = [];
  const phrase = samplePhrase("season");
  for (const entry of players) {
    const { player, featuredProp: prop, featuredHits: hits } = entry;
    if (!prop) continue;
    const base = { id: propId(entry), subject: player.name, href: links.player(player.id, prop.stat), targets: propTargets(entry) };
    const gradeTone = gradeStandOutTone(entry);
    const rateTone = hits ? hitRateTone(hits.hits, hits.total) : null;
    if (hits && rateTone) {
      const rate = hits.hits / hits.total;
      const grade = gradeTone === rateTone ? ` · graded ${prop.grade}` : "";
      rated.push({
        distance: Math.abs(rate - 0.5),
        total: hits.total,
        item: { ...base, tone: rateTone, figure: formatPercent(rate), text: `${overRecord(prop.line, prop.stat, hits.hits, hits.total, phrase)}${grade}` },
      });
    } else if (gradeTone && prop.grade) {
      const text = hits && hits.total > 0 ? overRecord(prop.line, prop.stat, hits.hits, hits.total, phrase) : `Over ${formatPropLine(prop.line, prop.stat)} · no games on record`;
      graded.push({ rank: gradeRank(prop.grade), item: { ...base, tone: gradeTone, figure: prop.grade, text } });
    }
  }
  const byId = (a: { item: StandOut }, b: { item: StandOut }) => a.item.id.localeCompare(b.item.id);
  return [
    ...rated.sort((a, b) => b.distance - a.distance || b.total - a.total || byId(a, b)).map(({ item }) => item),
    // Best grades first among the good, worst first among the bad.
    ...graded.sort((a, b) => (a.item.tone === "good" ? a.rank - b.rank : b.rank - a.rank) || byId(a, b)).map(({ item }) => item),
  ];
}
