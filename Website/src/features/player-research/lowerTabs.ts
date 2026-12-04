import { splitTarget, standOutTargets, type SplitKind } from "@/lib/research/standOuts/targets";

/** The research modules under the chart, one tab each, plus all four together. */
export const LOWER_TABS = ["zones", "shots", "plays", "similar", "all"] as const;
export type LowerTab = (typeof LOWER_TABS)[number];

const TAB_FOR_SPLIT: Record<SplitKind, LowerTab> = { zone: "zones", shot: "shots", play: "plays" };

/** The lower tab that shows a stand-out's target, or null when no lower module shows it. */
export function lowerTabForTarget(target: string): LowerTab | null {
  if (target === standOutTargets.similar) return "similar";
  const split = splitTarget(target);
  return split ? TAB_FOR_SPLIT[split.kind] : null;
}
