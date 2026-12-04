"use client";

import { useMemo, useState } from "react";
import type { PlayerResearch } from "@/data/types";
import { buildFilterContext } from "@/lib/research/context";
import {
  applyRankPreset,
  buildFilterCatalog,
  getFilterDef,
  hasRankRange,
  setFilterRange,
  toggleFilter,
  type ActiveFilter,
  type FilterId,
} from "@/lib/research/filters";
import { sliderTarget, type FilterActions } from "./FilterDrawer";

/**
 * The filter drawer's working state: the catalog for this player and game,
 * which filter the rank slider edits (not part of a shared link), and the
 * actions that write the active filters back through `onFilters`.
 */
export function usePlayerFilters(research: PlayerResearch, filters: ActiveFilter[], onFilters: (filters: ActiveFilter[]) => void) {
  const [focusId, setFocusId] = useState<FilterId | null>(null);
  const ctx = useMemo(() => buildFilterContext(research), [research]);
  const catalog = useMemo(() => buildFilterCatalog(ctx), [ctx]);
  const boundId = sliderTarget(catalog, filters, focusId)?.id ?? null;

  const actions: FilterActions = {
    onToggle: (id) => {
      const turningOn = !filters.some((filter) => filter.id === id);
      const def = getFilterDef(id);
      setFocusId(turningOn && def && hasRankRange(def) ? id : focusId === id ? null : focusId);
      onFilters(toggleFilter(filters, id));
    },
    onFocus: setFocusId,
    onRange: (id, min, max) => {
      setFocusId(id);
      onFilters(setFilterRange(filters, id, min, max));
    },
    onPreset: (id, preset) => {
      setFocusId(id);
      onFilters(applyRankPreset(filters, id, preset));
    },
    onReset: () => onFilters([]),
  };

  return { ctx, catalog, focusId, setFocusId, boundId, actions };
}
