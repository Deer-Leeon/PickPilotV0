"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { LEADER_FILTERS, type LeaderFilter, type LeaderWindow } from "@/lib/research/leaders";

const keys = {
  /** The server loads the date's games, so a new date reloads it. */
  date: parseAsString.withOptions({ shallow: false }),
  cat: parseAsStringLiteral(LEADER_FILTERS),
  game: parseAsString,
  window: parseAsStringLiteral(["l5", "l10"] as const),
  q: parseAsString,
  unique: parseAsString,
  /** The chart needs every player's log, which the server loads only for it. The table is the default. */
  view: parseAsStringLiteral(["chart"] as const).withOptions({ shallow: false }),
};

/**
 * Leaders' shareable state, read by the board and by its Stand Outs. All
 * categories, all games, the season, no search and every edge are the
 * defaults and stay out of the URL.
 */
export function useBroadcastLeadersParams() {
  const [params, setParams] = useQueryStates(keys);
  const category: LeaderFilter = params.cat ?? "ALL";
  const sample: LeaderWindow = params.window ?? "season";
  return {
    params,
    setParams,
    category,
    sample,
    unique: params.unique === "1",
    needle: params.q?.trim().toLowerCase() ?? "",
  };
}
