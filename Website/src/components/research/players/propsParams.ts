"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { BOARD_SAMPLES } from "@/lib/research/broadcast/boardSample";
import { STUDIO_TRENDS } from "@/lib/research/chart";
import { PROP_WINDOWS } from "@/lib/research/propWindows";
import { STAT_IDS } from "@/lib/research/stats";
import { BROADCAST_PLAYER_TABS, PLAYERS_BOARD_DEFAULTS, PLAYERS_ONLY } from "@/lib/routes";

/**
 * The date decides which night the server loads, so a new date reloads the page.
 * The player is already in that night, so choosing one only changes the address.
 * Player, night, expanded game, narrowing and stat push a history entry, so Back restores the
 * previous player and night. Chart chips still replace.
 * `compare` is an old link and is cleared.
 */
const keys = {
  player: parseAsString.withOptions({ history: "push" }),
  date: parseAsString.withOptions({ shallow: false, history: "push" }),
  compare: parseAsString,
  /** The expanded game in the column. None expands the open player's own game and `all` collapses them. With no player it also narrows the board, which is how Matchup's Players in this game links. */
  game: parseAsString.withOptions({ history: "push" }),
  /** Narrows the column to the expanded game. */
  only: parseAsStringLiteral([PLAYERS_ONLY]).withOptions({ history: "push" }),
  /** What is typed in the column's search, on the board and beside a player. */
  q: parseAsString,
  /** The board's filters, apart from the column's so they outlast an open player. Lists are comma separated. */
  games: parseAsString,
  cats: parseAsString,
  sample: parseAsStringLiteral(BOARD_SAMPLES).withDefault(PLAYERS_BOARD_DEFAULTS.sample),
  /** What is typed in the board's search. */
  find: parseAsString,
  /** The board's order. */
  sort: parseAsString,
  /** The stat of the column. None is points. With no player it is also read as that stat's board. */
  cat: parseAsString,
  /** The charted market. None means the player's default market. */
  stat: parseAsStringLiteral(STAT_IDS).withOptions({ history: "push" }),
  /** The custom line on a stat with none posted. None is the line near his recent average. */
  line: parseAsString,
  /** The chart's sample. None is the last 10, or last season for a player yet to play this one. */
  window: parseAsStringLiteral(PROP_WINDOWS),
  trend: parseAsStringLiteral(STUDIO_TRENDS),
  /** Chart filters. Absent means the plain last 10, so a shared link leaves it out. */
  filters: parseAsString,
  tab: parseAsStringLiteral(BROADCAST_PLAYER_TABS).withDefault("zones"),
};

/** The props page's shareable state. Defaults stay out of the URL. */
export function usePropsParams() {
  const [params, setParams] = useQueryStates(keys);
  return {
    params,
    setParams,
    query: params.q ?? "",
    sample: params.window,
    filters: params.filters,
    tab: params.tab,
  };
}

export type PropsParams = ReturnType<typeof usePropsParams>;
