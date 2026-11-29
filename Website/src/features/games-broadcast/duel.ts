import type { RotationPlayer, StatAverages } from "@/data/types";
import { propLeg } from "@/features/slip/legs";

export type SelectedDuel =
  | { type: "starter"; index: number }
  | { type: "bench"; side: "away" | "home"; playerId: string };

export function sameDuel(a: SelectedDuel, b: SelectedDuel): boolean {
  if (a.type === "starter" && b.type === "starter") return a.index === b.index;
  return a.type === "bench" && b.type === "bench" && a.side === b.side && a.playerId === b.playerId;
}

export interface DuelStatRow {
  label: "PTS" | "REB" | "AST";
  away: number;
  home: number;
  /** The side with the higher season average. A tie highlights neither. */
  leader: "away" | "home" | "none";
  awayPct: number;
  homePct: number;
}

export function featuredOverLeg(league: string, entry: RotationPlayer, opponentAbbr: string, atHome: boolean) {
  const prop = entry.featuredProp;
  if (!prop) return null;
  return propLeg({
    league,
    playerId: entry.player.id,
    playerName: entry.player.name,
    stat: prop.stat,
    line: prop.line,
    side: "over",
    price: prop.over.price,
    book: prop.over.book,
    matchup: atHome ? `vs ${opponentAbbr}` : `@ ${opponentAbbr}`,
    hits: entry.featuredHits?.hits ?? null,
    sample: entry.featuredHits?.total ?? null,
  });
}

export function duelStatRows(away: StatAverages, home: StatAverages): DuelStatRow[] {
  const keys = [
    ["pts", "PTS"],
    ["reb", "REB"],
    ["ast", "AST"],
  ] as const;
  return keys.map(([key, label]) => {
    const awayValue = away[key];
    const homeValue = home[key];
    const max = Math.max(awayValue, homeValue);
    const leader = awayValue === homeValue ? "none" : awayValue > homeValue ? "away" : "home";
    return {
      label,
      away: awayValue,
      home: homeValue,
      leader,
      awayPct: max === 0 ? 0 : (awayValue / max) * 100,
      homePct: max === 0 ? 0 : (homeValue / max) * 100,
    };
  });
}
