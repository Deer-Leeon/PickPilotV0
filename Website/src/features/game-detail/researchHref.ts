import type { RotationPlayer } from "@/data/types";
import { routes } from "@/lib/routes";

/** A player's research page, opened with their featured prop's stat already charted. */
export function researchHref(league: string, { player, featuredProp }: Pick<RotationPlayer, "player" | "featuredProp">): string {
  return routes.player(league, player.id, featuredProp ? { stat: featuredProp.stat } : undefined);
}
