import type { RadarAxis, TeamWindowProfile } from "@/data/types";
import { RADAR_AXES } from "@/lib/research/matchup";

export interface TeamRankCell {
  id: RadarAxis;
  label: string;
  awayRank: number;
  homeRank: number;
  /** The side with the better league rank. Rank 1 is best. A tie advantages neither. */
  advantage: "away" | "home" | "none";
}

/** Season radar ranks for the strip above the court. 3PM is the threes rank, not the three-point percentage. */
export function teamRankRibbon(away: TeamWindowProfile, home: TeamWindowProfile): TeamRankCell[] {
  return RADAR_AXES.map((axis) => {
    const awayRank = away.radar[axis.id];
    const homeRank = home.radar[axis.id];
    let advantage: TeamRankCell["advantage"] = "none";
    if (Number.isFinite(awayRank) && Number.isFinite(homeRank) && awayRank !== homeRank) {
      advantage = awayRank < homeRank ? "away" : "home";
    }
    return { id: axis.id, label: axis.label, awayRank, homeRank, advantage };
  });
}

/** Rank 1 is best. A missing number, or a tie, has no edge. */
export function rankEdge(rank: number, opponent: number): "better" | "worse" | "tie" {
  if (!Number.isFinite(rank) || !Number.isFinite(opponent) || rank === opponent) return "tie";
  return rank < opponent ? "better" : "worse";
}
