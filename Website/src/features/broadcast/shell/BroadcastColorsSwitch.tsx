"use client";

import { HeaderChoiceGroup } from "@/components/shell/HeaderChoiceGroup";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { BROADCAST_PALETTE_LABELS, BROADCAST_PALETTES, useBroadcastPalette } from "./broadcastPalette";

const OPTIONS = BROADCAST_PALETTES.map((value) => ({ value, label: BROADCAST_PALETTE_LABELS[value] }));

/** Broadcast's three colors, held in one group in the top bar. */
export function BroadcastColorsSwitch() {
  const { palette, selectPalette } = useBroadcastPalette();
  return (
    <HeaderChoiceGroup label="Colors">
      <SegmentedControl bare label="Colors" options={OPTIONS} value={palette} onChange={selectPalette} font="sans" />
    </HeaderChoiceGroup>
  );
}
