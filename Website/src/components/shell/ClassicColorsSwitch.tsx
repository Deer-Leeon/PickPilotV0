"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { HeaderChoiceGroup } from "./HeaderChoiceGroup";
import { CLASSIC_PALETTE_LABELS, CLASSIC_PALETTES, useClassicPalette } from "./classicPalette";

const OPTIONS = CLASSIC_PALETTES.map((value) => ({ value, label: CLASSIC_PALETTE_LABELS[value] }));

/** Classic's three colors, held in one group in the top bar. */
export function ClassicColorsSwitch() {
  const { palette, selectPalette } = useClassicPalette();
  return (
    <HeaderChoiceGroup label="Colors">
      <SegmentedControl bare label="Colors" options={OPTIONS} value={palette} onChange={selectPalette} font="sans" />
    </HeaderChoiceGroup>
  );
}
