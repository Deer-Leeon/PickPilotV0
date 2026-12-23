"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { isPropCategory, type PropCategory, type PropSort } from "@/lib/research/broadcast/propQueue";
import { STUDIO_TRENDS } from "@/lib/research/chart";
import { PROP_WINDOWS } from "@/lib/research/propWindows";
import { STAT_IDS } from "@/lib/research/stats";
import { BROADCAST_PLAYER_TABS } from "@/lib/routes";

/**
 * The date decides which night the server loads, so a new date reloads the page.
 * The player is already in that night, so choosing one only changes the address.
 * Player, night and roster game push a history entry, so Back restores the
 * previous player and night. Chart chips still replace.
 * `compare` is an old link and is cleared.
 */
const keys = {
  player: parseAsString.withOptions({ history: "push" }),
  date: parseAsString.withOptions({ shallow: false, history: "push" }),
  compare: parseAsString,
  game: parseAsString.withOptions({ history: "push" }),
  q: parseAsString,
  sort: parseAsString,
  /** The roster's category filter. */
  cat: parseAsString,
  /** The charted market. None means the player's default market. */
  stat: parseAsStringLiteral(STAT_IDS),
  window: parseAsStringLiteral(PROP_WINDOWS).withDefault("l10"),
  trend: parseAsStringLiteral(STUDIO_TRENDS),
  /** Chart filters. Absent means the plain last 10, so a shared link leaves it out. */
  filters: parseAsString,
  tab: parseAsStringLiteral(BROADCAST_PLAYER_TABS).withDefault("zones"),
};

/** The props page's shareable state. Defaults stay out of the URL. */
export function usePropsParams() {
  const [params, setParams] = useQueryStates(keys);
  const category: PropCategory = isPropCategory(params.cat) ? params.cat : "ALL";
  const sort: PropSort = params.sort === "grade" || params.sort === "hitRate" ? params.sort : "slate";
  return {
    params,
    setParams,
    query: params.q ?? "",
    category,
    sample: params.window,
    filters: params.filters,
    sort,
    tab: params.tab,
  };
}

export type PropsParams = ReturnType<typeof usePropsParams>;
