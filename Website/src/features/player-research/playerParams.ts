import { createParser, parseAsStringLiteral } from "nuqs";
import type { StatId } from "@/data/types";
import { TREND_METRICS, type TrendMetric } from "@/lib/research/chart";
import { parseFilters, serializeFilters, type ActiveFilter } from "@/lib/research/filters";
import { SAMPLE_WINDOWS, type SampleWindow } from "@/lib/research/sample";
import { STAT_IDS } from "@/lib/research/stats";
import { LOWER_TABS, type LowerTab } from "./lowerTabs";

/**
 * URL state for the player research page. Defaults are left out of the URL,
 * so a shared link reproduces exactly what the sender was looking at:
 *
 *   ?stat=REB                    stat family (defaults to the player's featured prop)
 *   &sample=season               l5 | l10 (default) | season
 *   &filters=dvp:18-30,home_split   active filters, rank filters with their window
 *   &trend=min                   trend line: oppDef | pnr | min | fga (left out when off)
 *   &tab=similar                 lower module: zones | shots | plays | similar | all
 *   &panel=filters               filter drawer open
 */
export interface PlayerPageState {
  /** Null means "the player's featured prop". */
  stat: StatId | null;
  sample: SampleWindow;
  filters: ActiveFilter[];
  /** Null when no trend line is added. */
  trend: TrendMetric | null;
  tab: LowerTab;
  panel: "filters" | null;
}

/** What a player page shows before the reader changes anything, and what the server renders. */
export const PLAYER_DEFAULTS: PlayerPageState = { stat: null, sample: "l10", filters: [], trend: null, tab: "zones", panel: null };

const parseAsFilters = createParser<ActiveFilter[]>({
  parse: (value) => parseFilters(value),
  serialize: (filters) => serializeFilters(filters),
  eq: (a, b) => serializeFilters(a) === serializeFilters(b),
});

export const playerParsers = {
  stat: parseAsStringLiteral(STAT_IDS),
  sample: parseAsStringLiteral(SAMPLE_WINDOWS).withDefault(PLAYER_DEFAULTS.sample),
  filters: parseAsFilters.withDefault(PLAYER_DEFAULTS.filters),
  trend: parseAsStringLiteral(TREND_METRICS),
  tab: parseAsStringLiteral(LOWER_TABS).withDefault(PLAYER_DEFAULTS.tab),
  panel: parseAsStringLiteral(["filters"] as const),
};
