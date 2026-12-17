import { gameForTeam, type DatedGame } from "@/lib/search/destination";
import type { TeamNight } from "@/lib/research/team/teamLog";

/** The night in view when this club plays it, otherwise the next one, otherwise the last. */
export function linkedNight(teamId: string, nights: readonly TeamNight[], dated: readonly DatedGame[], day: string): TeamNight | null {
  const linked = gameForTeam(teamId, dated, day);
  if (!linked) return null;
  return nights.find((night) => night.id === linked.gameId && night.date === linked.date) ?? null;
}
