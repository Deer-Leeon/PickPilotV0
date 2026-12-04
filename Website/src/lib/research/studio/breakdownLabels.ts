import type { PlayTypeId, PositionGroup, ShotTypeId, ShotZoneId } from "@/data/types";
import type { StudioBreakdown } from "@/lib/routes";
import { ZONE_LABELS } from "../courtGeometry";
import { splitTarget, standOutTargets, type SplitKind } from "../standOuts/targets";

/** What Studio Players' matchup breakdown calls each split, shared by the card and its Stand Outs. */

export const SHOT_NAMES: Record<ShotTypeId, string> = {
  pullUp: "Pull-up jumpers",
  rim: "Rim and paint (under 10 ft)",
  catchShoot: "Catch and shoot",
};

export const PLAY_NAMES: Record<PlayTypeId, string> = {
  pnrHandler: "Pick and roll handler",
  iso: "Isolation",
  transition: "Transition",
  spotUp: "Spot-up",
  postUp: "Post-up and off-screen",
};

/** "Similar forwards vs the Celtics". */
export const POSITION_GROUP_NAMES: Record<PositionGroup, string> = { guards: "guards", wings: "forwards", bigs: "centers" };

export function splitName(kind: SplitKind, id: string): string {
  if (kind === "zone") return ZONE_LABELS[id as ShotZoneId]?.name ?? id;
  if (kind === "shot") return SHOT_NAMES[id as ShotTypeId] ?? id;
  return PLAY_NAMES[id as PlayTypeId] ?? id;
}

const BREAKDOWN_FOR: Record<SplitKind, StudioBreakdown> = { zone: "zones", shot: "shots", play: "plays" };

/** The breakdown view that shows a stand-out's target, or null when the breakdown does not show it. */
export function breakdownForTarget(target: string): StudioBreakdown | null {
  if (target === standOutTargets.similar) return "similar";
  const split = splitTarget(target);
  return split ? BREAKDOWN_FOR[split.kind] : null;
}
