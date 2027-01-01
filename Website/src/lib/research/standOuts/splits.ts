import type { PlayerResearch, StatId } from "@/data/types";
import { isSoftMatchup, isToughMatchup } from "../matchup";
import { isCoreStat, STAT_FAMILIES } from "../stats";
import type { StandOut, StandOutTone } from "./standOut";
import { standOutTargets, type SplitKind } from "./targets";

/** A zone, shot type or play type has to carry at least this share of his offense, in percent, to be called out. */
export const MIN_SPLIT_SHARE = 15;

/** How many soft and how many tough splits the list keeps, so the breakdown cannot fill it. */
const SPLITS_PER_TONE = 2;

/** Three-point makes only come from the three-point zones and from jumpers. */
const THREE_POINT_SPLITS: Readonly<Record<SplitKind, readonly string[]>> = {
  zone: ["atb3", "lc3", "rc3"],
  shot: ["pullUp", "catchShoot"],
  play: [],
};

export function defenseTone(rank: number): StandOutTone | null {
  if (isSoftMatchup(rank)) return "good";
  return isToughMatchup(rank) ? "bad" : null;
}

/** Which splits bear on a market: all of them when it counts points, the three-point ones for threes, none otherwise. */
function splitApplies(stat: StatId, kind: SplitKind, id: string): boolean {
  if (stat === "Q1PTS" || stat === "H1PTS" || (isCoreStat(stat) && STAT_FAMILIES[stat].components.includes("pts"))) return true;
  return stat === "3PM" && THREE_POINT_SPLITS[kind].includes(id);
}

/**
 * The season profile's zones, shot types and play types that bear on the
 * market, with a soft or tough defense against them. Each points at its row
 * in the page's breakdown, named the way that page names it.
 */
export function splitStandOuts(
  research: PlayerResearch,
  stat: StatId,
  name: (kind: SplitKind, id: string) => string,
  kinds: readonly SplitKind[] = ["zone", "shot", "play"],
): StandOut[] {
  const { shotProfile } = research;
  const rows: { kind: SplitKind; id: string; share: number; rank: number }[] = [
    ...shotProfile.zones.season.map((split) => ({ kind: "zone" as const, id: split.zone, share: split.share, rank: split.oppRank })),
    ...shotProfile.shotTypes.season.map((split) => ({ kind: "shot" as const, id: split.type, share: split.share, rank: split.oppRank })),
    ...shotProfile.playTypes.season.map((split) => ({ kind: "play" as const, id: split.type, share: split.share, rank: split.oppRank })),
  ].flatMap((row) => (typeof row.rank === "number" ? [{ ...row, rank: row.rank }] : []));
  const found = rows.flatMap((row): { item: StandOut; share: number }[] => {
    const tone = defenseTone(row.rank);
    if (!tone || !kinds.includes(row.kind) || row.share < MIN_SPLIT_SHARE || !splitApplies(stat, row.kind, row.id)) return [];
    const of = row.kind === "play" ? "of plays" : "of shots";
    return [
      {
        share: row.share,
        item: {
          id: `split:${row.kind}:${row.id}`,
          tone,
          subject: name(row.kind, row.id),
          figure: `#${row.rank}`,
          text: `${row.share}% ${of} · ${tone === "good" ? "soft" : "tough"}`,
          href: null,
          targets: [standOutTargets.split(row.kind, row.id)],
        },
      },
    ];
  });
  const byShare = (a: { item: StandOut; share: number }, b: { item: StandOut; share: number }) => b.share - a.share || a.item.id.localeCompare(b.item.id);
  const keep = (tone: StandOutTone) => found.filter(({ item }) => item.tone === tone).sort(byShare).slice(0, SPLITS_PER_TONE);
  return [...keep("good"), ...keep("bad")].map(({ item }) => item);
}
