"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { isPropCategory, type PropCategory, type PropSort } from "@/lib/research/broadcast/propQueue";
import { STUDIO_TRENDS } from "@/lib/research/chart";
import { PROP_WINDOWS } from "@/lib/research/propWindows";
import { STAT_IDS } from "@/lib/research/stats";
import { BROADCAST_PLAYER_TABS } from "@/lib/routes";

/** The date and player decide what the server loads (the night, their research, the Stand Outs), so they reload it. `compare` is an old link and is cleared. */
const keys = {
  player: parseAsString.withOptions({ shallow: false }),
  date: parseAsString.withOptions({ shallow: false }),
  compare: parseAsString.withOptions({ shallow: false }),
  game: parseAsString,
  q: parseAsString,
  sort: parseAsString,
  /** The roster's category filter. */
  cat: parseAsString,
  /** The charted market. None means the player's default market. */
  stat: parseAsStringLiteral(STAT_IDS),
  window: parseAsStringLiteral(PROP_WINDOWS).withDefault("l10"),
  trend: parseAsStringLiteral(STUDIO_TRENDS),
  tab: parseAsStringLiteral(BROADCAST_PLAYER_TABS).withDefault("zones"),
};

/** The props page's shareable state. Defaults stay out of the URL. */
export function usePropsParams() {
  const [params, setParams] = useQueryStates(keys);
  const category: PropCategory = isPropCategory(params.cat) ? params.cat : "ALL";
  const sort: PropSort = params.sort === "grade" || params.sort === "hitRate" ? params.sort : "slate";
  return { params, setParams, query: params.q ?? "", category, sample: params.window, sort, tab: params.tab };
}

export type PropsParams = ReturnType<typeof usePropsParams>;
