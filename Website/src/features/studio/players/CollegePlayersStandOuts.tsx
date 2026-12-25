"use client";

import { StandOutList } from "@/components/ui/StandOutList";
import { collegePlayerStandOuts } from "@/lib/research/standOuts/collegePlayers";
import type { CollegePlayerLogGame, CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";

/** College Players stand-outs for the player on screen. */
export function CollegePlayersStandOuts({ player, log }: { player: CollegeRosterPlayer | null; log: readonly CollegePlayerLogGame[] }) {
  return <StandOutList items={player ? collegePlayerStandOuts(player, log) : []} />;
}
