import type { Team } from "../../types";
import type { MockupComparison, MockupComparisonClub } from "@/lib/research/studio/mockupComparison";
import { clubGame } from "@/lib/research/studio/teamHealth";
import { DEFAULT_SEASON } from "@/lib/season";
import { loadMockupCast } from "./realMatchupLoad";
import { loadRealProfiles } from "./realResearchLoad";
import { loadRealGames } from "./realSchedule";
import { NBA_TEAMS } from "./teams";

/**
 * Both clubs' saved team profiles for the game Health uses:
 * the soonest game that has not started, or the most recent when none is ahead.
 */
export function loadMockupComparison(): MockupComparison[] {
  const games = loadRealGames();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  const profiles = loadRealProfiles(DEFAULT_SEASON);
  const club = (team: Team): MockupComparisonClub | null => {
    const profile = profiles.get(team.abbr);
    return profile ? { team, profile } : null;
  };
  return loadMockupCast().flatMap((player): MockupComparison[] => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    if (!game) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null }];
    }
    return [
      {
        playerId: player.id,
        away: club(game.away.team),
        home: club(game.home.team),
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
      },
    ];
  });
}
