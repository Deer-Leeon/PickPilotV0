import type { Game } from "@/data/types";
import type { MockupTop25Club } from "@/lib/research/studio/mockupTop25";
import type { MockupRestClub } from "@/lib/research/studio/teamRest";
import { missingLineFinding, rankedClubFinding, restGapFinding, top25RecordFinding } from "./college";
import { pickStandOuts, type StandOut } from "./standOut";

export interface CollegeMatchupStandOutInput {
  game: Game;
  rest: { away: MockupRestClub; home: MockupRestClub };
  top25: { away: MockupTop25Club; home: MockupTop25Club };
}

/**
 * College Matchup: a ranked club, a large rest gap, a missing line, and a
 * Top 25 record, each pointing at the Odds or Top 25 spot that shows it.
 */
export function collegeMatchupStandOuts({ game, rest, top25 }: CollegeMatchupStandOutInput): StandOut[] {
  const ranked = [rankedClubFinding(game, game.away, null, false), rankedClubFinding(game, game.home, null, false)]
    .filter((item): item is StandOut => item !== null)
    .sort((a, b) => rankOf(a) - rankOf(b) || a.id.localeCompare(b.id));
  const restGap = restGapFinding(rest.away, rest.home);
  const records = [top25RecordFinding(top25.away), top25RecordFinding(top25.home)]
    .filter((item): item is StandOut => item !== null)
    .sort((a, b) => distance(b) - distance(a) || a.id.localeCompare(b.id));
  const missing = missingLineFinding(game, null, false);
  return pickStandOuts([ranked, restGap ? [restGap] : [], records, missing ? [missing] : []]);
}

function rankOf(item: StandOut): number {
  const rank = Number(item.figure?.slice(1));
  return Number.isFinite(rank) ? rank : 99;
}

function distance(item: StandOut): number {
  const rate = Number(item.figure?.replace("%", "")) / 100;
  return Number.isFinite(rate) ? Math.abs(rate - 0.5) : 0;
}
