"use client";

import { useState } from "react";
import type { PlayerResearch } from "@/data/types";
import type { BroadcastPropPlayer } from "@/lib/research/broadcast/broadcastProps";

interface SettledPlayer {
  player: BroadcastPropPlayer;
  partner: BroadcastPropPlayer | null;
  research: PlayerResearch;
  tip: string | null;
}

/** A missing partner and an empty one are the same slot. `?.id` on null is undefined, which must not count as a new partner. */
export function samePartner(left: { id: string } | null | undefined, right: { id: string } | null | undefined): boolean {
  return (left?.id ?? null) === (right?.id ?? null);
}

/**
 * The player on the chart stays whole while the next one's research is on the
 * way. The URL can move first; the chart, the court and the header swap
 * together once that payload has arrived.
 */
export function useSettledPlayer({
  selected,
  partner,
  research,
  researchFor,
  partnerFor,
  tip,
}: {
  selected: BroadcastPropPlayer | null;
  partner: BroadcastPropPlayer | null;
  research: PlayerResearch | null;
  researchFor: string | null;
  partnerFor: string | null;
  tip: string | null;
}): SettledPlayer | null {
  const [settled, setSettled] = useState<SettledPlayer | null>(null);
  const ready =
    selected !== null &&
    research !== null &&
    research.player.id === selected.id &&
    researchFor === selected.id &&
    partnerFor === (partner?.id ?? null);
  if (!ready || !selected || !research) return settled;
  const next = { player: selected, partner, research, tip };
  const same =
    settled !== null &&
    settled.player.id === selected.id &&
    samePartner(settled.partner, partner) &&
    settled.research === research &&
    settled.tip === tip;
  if (!same) setSettled(next);
  return next;
}
