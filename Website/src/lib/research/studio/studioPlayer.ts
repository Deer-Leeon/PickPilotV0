import type { Grade, PlayerGameLogEntry, PlayerProp } from "@/data/types";
import { gradeRank } from "@/lib/research/grades";
import { computeHitRate } from "@/lib/research/hitRate";
import { getStatValue } from "@/lib/research/stats";

/** Best stored grade first, then the higher hit rate. */
export function compareProps(leftGrade: Grade | null, leftRate: number | null, rightGrade: Grade | null, rightRate: number | null): number {
  const byGrade = (leftGrade ? gradeRank(leftGrade) : 99) - (rightGrade ? gradeRank(rightGrade) : 99);
  if (byGrade !== 0) return byGrade;
  return (rightRate ?? -1) - (leftRate ?? -1);
}

/** Posted props in the same order the markets card and the chart use. */
export function orderProps(props: readonly PlayerProp[], log: readonly PlayerGameLogEntry[]): PlayerProp[] {
  return props
    .map((prop) => ({ prop, rate: computeHitRate(log.map((game) => getStatValue(game, prop.stat)), prop.line).rate }))
    .sort((a, b) => compareProps(a.prop.grade, a.rate, b.prop.grade, b.rate))
    .map((entry) => entry.prop);
}
