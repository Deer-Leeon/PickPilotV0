import type { GameRosters, RotationPlayer } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import type { SlipLeg } from "@/features/slip/slipStore";
import { gradeStandOuts, hitRateStandOuts } from "@/lib/research/standOuts/props";
import { pickStandOuts, type StandOut } from "@/lib/research/standOuts/standOut";

export interface GameStandOutPick {
  standOut: StandOut;
  /** The Over on the featured prop behind the finding. Null when that prop is missing. */
  leg: SlipLeg | null;
}

function playersOf(rosters: GameRosters) {
  return [...rosters.away.starters, ...rosters.away.bench, ...rosters.home.starters, ...rosters.home.bench];
}

function toPick(standOut: StandOut, players: readonly RotationPlayer[], rosters: GameRosters, league: string): GameStandOutPick {
  const entry = players.find((player) => `prop:${player.player.id}:${player.featuredProp?.stat ?? "none"}` === standOut.id);
  const prop = entry?.featuredProp;
  if (!entry || !prop) return { standOut, leg: null };
  const atHome = entry.player.teamId === rosters.home.team.id;
  return {
    standOut,
    leg: propLeg({
      league,
      playerId: entry.player.id,
      playerName: entry.player.name,
      stat: prop.stat,
      line: prop.line,
      side: "over",
      price: prop.over.price,
      book: prop.over.book,
      matchup: atHome ? `vs ${rosters.away.team.abbr}` : `@ ${rosters.home.team.abbr}`,
      hits: entry.featuredHits?.hits ?? null,
      sample: entry.featuredHits?.total ?? null,
    }),
  };
}

/** Every player finding this game already produces, strongest first, each with the Over it can save. */
export function gameStandOuts(rosters: GameRosters | null, league: string): GameStandOutPick[] {
  if (!rosters) return [];
  const players = playersOf(rosters);
  return pickStandOuts([hitRateStandOuts(players, league), gradeStandOuts(players, league)]).map((standOut) =>
    toPick(standOut, players, rosters, league),
  );
}

/** The first thing that stands out among this game's own players, and the prop it can save. */
export function gameStandOut(rosters: GameRosters | null, league: string): GameStandOutPick | null {
  return gameStandOuts(rosters, league)[0] ?? null;
}
