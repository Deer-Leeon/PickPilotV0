"use client";

import { PreviewWordmark } from "@/components/preview/PreviewChrome";
import { HeaderChoiceGroup } from "@/components/shell/HeaderChoiceGroup";
import { HeaderCluster } from "@/components/shell/HeaderCluster";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { League } from "@/data/types";
import { routes } from "@/lib/routes";
import { STUDIO_PALETTE_LABELS, STUDIO_PALETTES, useStudioPalette, withStudioPalette, type StudioPalette } from "../studioParams";

const PALETTE_OPTIONS = STUDIO_PALETTES.map((value) => ({ value, label: STUDIO_PALETTE_LABELS[value] }));

/** The three Studio colors, grouped in the top bar. */
function ColorsSwitch({ palette, onChange }: { palette: StudioPalette; onChange: (palette: StudioPalette) => void }) {
  return (
    <HeaderChoiceGroup label="Colors">
      <SegmentedControl bare label="Colors" options={PALETTE_OPTIONS} value={palette} onChange={onChange} font="sans" />
    </HeaderChoiceGroup>
  );
}

/**
 * The top bar: wordmark and league, then Colors, Styles, and Stand Outs and the slip.
 * Page context lives in the context bar below.
 */
export function StudioHeader({ league }: { league: League }) {
  const { palette, selectPalette } = useStudioPalette();
  return (
    <header className="relative z-40 flex h-14 shrink-0 flex-nowrap items-center gap-3 border-b border-border bg-panel px-3 sm:px-4">
      <PreviewWordmark href={withStudioPalette(routes.studioGames(league.id), palette)} className="text-fg" />
      <span className="shrink-0 rounded-full bg-fg px-2.5 py-1 text-caption font-semibold text-canvas">{league.name}</span>
      <HeaderCluster tone="studio" beforeStandOuts={<ColorsSwitch palette={palette} onChange={selectPalette} />} />
    </header>
  );
}
