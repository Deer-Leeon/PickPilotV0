import type { PlayTypeId, ShotTypeId, ShotZoneId } from "@/data/types";
import { ZONE_LABELS } from "./courtGeometry";
import type { SplitKind } from "./standOuts/targets";

/** What Classic's player page calls each shot type and play type, shared by its modules and its Stand Outs. */

export const SHOT_TYPE_LABELS: Record<ShotTypeId, { name: string; short: string }> = {
  pullUp: { name: "Pull-Up Jumpers", short: "Pull-Up" },
  rim: { name: "Rim & Paint (<10 ft)", short: "Rim <10ft" },
  catchShoot: { name: "Catch & Shoot", short: "Catch & Shoot" },
};

export const PLAY_TYPE_LABELS: Record<PlayTypeId, string> = {
  pnrHandler: "Pick & Roll Handler",
  iso: "Isolation",
  transition: "Transition",
  spotUp: "Spot-Up",
  postUp: "Post-Up & Off-Screen",
};

/** A zone, shot type or play type by the name its row carries on Classic's player page. */
export function classicSplitName(kind: SplitKind, id: string): string {
  if (kind === "zone") return ZONE_LABELS[id as ShotZoneId]?.name ?? id;
  if (kind === "shot") return SHOT_TYPE_LABELS[id as ShotTypeId]?.name ?? id;
  return PLAY_TYPE_LABELS[id as PlayTypeId] ?? id;
}
