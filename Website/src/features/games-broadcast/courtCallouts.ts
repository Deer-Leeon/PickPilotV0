import type { TeamWindowProfile } from "@/data/types";
import { formatTeamStat } from "@/lib/research/matchup";

export interface CourtCallout {
  id: "away-three" | "away-reb" | "home-defense" | "home-pace";
  text: string;
}

/**
 * The four zone notes on the court. Each one pairs a season rank with the
 * opponent's matching rank. A percentage or rank that is not a real number
 * is left out.
 */
export function courtCallouts(
  awayAbbr: string,
  homeAbbr: string,
  away: TeamWindowProfile,
  home: TeamWindowProfile,
): CourtCallout[] {
  const three = away.offense.fg3Pct;
  const percentage = Number.isFinite(three.value) ? ` · ${formatTeamStat(three.value, true)}` : "";
  const threeLead = Number.isFinite(three.rank) ? `${awayAbbr} #${three.rank} 3PT${percentage}` : `${awayAbbr} 3PT${percentage}`;
  const againstDefense = named(homeAbbr, home.radar.def, "DEF");
  return [
    { id: "away-three", text: againstDefense ? `${threeLead} (vs ${againstDefense})` : threeLead },
    { id: "away-reb", text: pair(named(awayAbbr, away.radar.reb, "REB"), named(homeAbbr, home.radar.reb, "REB")) },
    { id: "home-defense", text: pair(named(homeAbbr, home.radar.def, "DEF"), named(awayAbbr, away.radar.off, "OFF")) },
    { id: "home-pace", text: pair(named(homeAbbr, home.offense.pace.rank, "PACE"), named(awayAbbr, away.offense.pace.rank, "PACE")) },
  ];
}

function named(abbr: string, rank: number, tag: string): string | null {
  return Number.isFinite(rank) ? `${abbr} #${rank} ${tag}` : null;
}

function pair(lead: string | null, opponent: string | null): string {
  if (lead && opponent) return `${lead} · ${opponent}`;
  return lead ?? opponent ?? "";
}
