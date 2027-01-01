import type { Player, PlayerResearch } from "@/data/types";
import { gameMarks, type InjuryMark } from "./injuryMark";

export type Teammate = Pick<Player, "id" | "name" | "headshotKey"> & { injury?: InjuryMark };

/** True when the teammate played that night. A file packed before With uses "not out". */
export function teammatePlayed(game: { teammatesOut: readonly string[]; teammatesWith?: readonly string[] }, id: string): boolean {
  if (game.teammatesWith) return game.teammatesWith.includes(id);
  return !game.teammatesOut.includes(id);
}

/** True when the teammate was inside tenure and did not play. */
export function teammateSat(game: { teammatesOut: readonly string[] }, id: string): boolean {
  return game.teammatesOut.includes(id);
}

/**
 * The others on his club's rotation for this game, including a teammate the
 * lineup left out. Players the report puts in the G League are left out.
 */
export function filterTeammates({ game, rosters, isHome, player }: Pick<PlayerResearch, "game" | "rosters" | "isHome" | "player">): Teammate[] {
  const side = isHome ? rosters.home : rosters.away;
  const marks = gameMarks(game, rosters);
  const seen = new Set([player.id]);
  const listed: Teammate[] = [];
  const add = (id: string, name: string, headshotKey: string | null) => {
    if (seen.has(id) || marks.get(id)?.gLeague) return;
    seen.add(id);
    const injury = marks.get(id);
    listed.push(injury ? { id, name, headshotKey, injury } : { id, name, headshotKey });
  };
  for (const { player: mate } of [...side.starters, ...side.bench]) add(mate.id, mate.name, mate.headshotKey);
  for (const entry of side.injuries) {
    if (entry.playerId) add(entry.playerId, entry.playerName, entry.headshotKey);
  }
  return listed;
}
