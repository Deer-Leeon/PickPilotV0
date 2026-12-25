"use client";

import { StandOutList } from "@/components/ui/StandOutList";
import type { PlayerResearch } from "@/data/types";
import { collegePlayerStandOuts } from "@/lib/research/standOuts/collegePlayers";
import { playerMarketStandOuts } from "@/lib/research/standOuts/playerMarket";
import { broadcastMarket } from "@/lib/research/broadcast/broadcastProps";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import type { CollegePlayerLogGame, CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";
import { useCollegeLinedParams } from "../studioParams";

const COLLEGE_PLAYER_SHOWS = { splits: [], similar: false } as const;

/** College Players stand-outs: the chart when a line is posted, otherwise last-five form. */
export function CollegePlayersStandOuts({
  player,
  log,
  research,
}: {
  player: CollegeRosterPlayer | null;
  log: readonly CollegePlayerLogGame[];
  research: PlayerResearch | null;
}) {
  if (research) return <LinedStandOuts research={research} />;
  return <StandOutList items={player ? collegePlayerStandOuts(player, log) : []} />;
}

function LinedStandOuts({ research }: { research: PlayerResearch }) {
  const { stat, window } = useCollegeLinedParams();
  const ordered = orderProps(research.props, research.gameLog);
  const market = broadcastMarket(ordered, ordered.find((item) => item.isFeatured)?.stat ?? null, stat);
  const items = market ? playerMarketStandOuts({ research, stat: market.stat, window }, COLLEGE_PLAYER_SHOWS) : [];
  return <StandOutList items={items} />;
}
