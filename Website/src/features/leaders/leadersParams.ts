import { parseAsStringLiteral } from "nuqs";
import { DEFAULT_LEADER_WINDOW, LEADER_FILTERS, LEADER_WINDOWS } from "@/lib/research/leaders";

/**
 * URL state for the Leaders page. The defaults are left out of the URL.
 *
 *   ?cat=REB        category (ALL | PTS | REB | AST | 3PM | COMBO | TEAM)
 *   ?window=l5      sample the board ranks by (l5 | l10 | season, default l10)
 */
export const leaderParsers = {
  cat: parseAsStringLiteral(LEADER_FILTERS).withDefault("ALL"),
  window: parseAsStringLiteral(LEADER_WINDOWS).withDefault(DEFAULT_LEADER_WINDOW),
};