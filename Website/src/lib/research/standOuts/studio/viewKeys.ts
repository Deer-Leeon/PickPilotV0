import type { MatchupSample, StatId, StatWindow } from "@/data/types";
import type { PropWindow } from "../../propWindows";
import type { EdgeStat } from "../../studio/scoringEdge";

/*
 * The keys a Studio slot files its lists under and the panel looks them up
 * by. No colons: React sends a repeated object as a reference to the path it
 * was first sent at, and a key with a colon in it stops that.
 */

export function matchupViewKey(gameId: string, window: StatWindow | MatchupSample, stat: EdgeStat): string {
  return `${gameId}/${window}/${stat}`;
}

export function playerViewKey(stat: StatId, window: PropWindow): string {
  return `${stat}/${window}`;
}
