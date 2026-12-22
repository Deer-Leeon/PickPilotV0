import type { MockupLineups } from "@/lib/research/studio/mockupLineups";
import { clubGame } from "@/lib/research/studio/teamHealth";
import { buildRealMatchupSource } from "./realMatchup";
import { loadGoatIndex, loadMockupCast } from "./realMatchupLoad";
import { loadRealGames } from "./realSchedule";
import { NBA_TEAMS } from "./teams";

/**
 * Both clubs' starters for the game Health uses: the soonest game that has not
 * started, or the most recent when none is ahead. Each starter carries his samples.
 */
export function loadMockupLineups(): MockupLineups[] {
  const games = loadRealGames();
  const index = loadGoatIndex();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  return loadMockupCast().flatMap((player): MockupLineups[] => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    if (!game) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null, status: null }];
    }
    const { rosters } = buildRealMatchupSource(game, index);
    return [
      {
        playerId: player.id,
        away: { team: game.away.team, starters: rosters.away.starters },
        home: { team: game.home.team, starters: rosters.home.starters },
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
        status: rosters.lineupStatus,
      },
    ];
  });
}
