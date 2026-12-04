"use client";

import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { isFilterTarget } from "@/lib/research/standOuts/targets";
import { lowerTabForTarget } from "./lowerTabs";
import type { PlayerPageState } from "./playerParams";

/**
 * Shows what a stand-out points at before the frame looks for it: opponent
 * ranks live in the filter drawer, and zones, shot types, play types and
 * similar players in their own tab under the chart.
 */
export function usePlayerReveal(state: PlayerPageState, update: (patch: Partial<PlayerPageState>) => void) {
  useLocateStandOut((targets, event) => {
    const openFilters = targets.some(isFilterTarget) && state.panel !== "filters";
    const tab = targets.map(lowerTabForTarget).find((found) => found !== null) ?? null;
    const openTab = tab !== null && state.tab !== tab && state.tab !== "all";
    if (!openFilters && !openTab) return;
    event.preventDefault();
    update({ ...(openFilters ? { panel: "filters" as const } : {}), ...(openTab ? { tab } : {}) });
  });
}
