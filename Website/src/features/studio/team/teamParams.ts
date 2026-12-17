"use client";

import { parseAsStringLiteral, useQueryStates } from "nuqs";
import type { MatchupSample, StatWindow } from "@/data/types";
import { TEAM_RESULT_DEFAULT_MARKET, TEAM_RESULT_MARKETS, type TeamResultMarket } from "@/lib/research/team/teamLog";
import { STUDIO_TEAM_DEFAULTS } from "@/lib/routes";

const WINDOWS = ["l5", "l10", "l20", "season", "prior", "h2h"] as const satisfies readonly MatchupSample[];
const RANKS = ["l3", "l5", "season"] as const satisfies readonly StatWindow[];

/**
 * The team page's chart market, sample and rank window. Win, this season and
 * the season ranks are the defaults and stay out of the URL.
 */
export function useTeamView() {
  const [view, setView] = useQueryStates(
    {
      market: parseAsStringLiteral(TEAM_RESULT_MARKETS).withDefault(STUDIO_TEAM_DEFAULTS.market),
      window: parseAsStringLiteral(WINDOWS).withDefault(STUDIO_TEAM_DEFAULTS.window),
      ranks: parseAsStringLiteral(RANKS).withDefault(STUDIO_TEAM_DEFAULTS.ranks),
    },
    { history: "replace" },
  );
  return {
    market: view.market,
    window: view.window,
    ranks: view.ranks,
    setMarket: (market: TeamResultMarket) => void setView({ market: market === TEAM_RESULT_DEFAULT_MARKET ? null : market }),
    setWindow: (window: MatchupSample) => void setView({ window: window === STUDIO_TEAM_DEFAULTS.window ? null : window }),
    setRanks: (ranks: StatWindow) => void setView({ ranks: ranks === STUDIO_TEAM_DEFAULTS.ranks ? null : ranks }),
  };
}
