import type { MockupInjuries } from "@/lib/research/studio/mockupInjuries";
import { clubGame } from "@/lib/research/studio/teamHealth";
import { buildRealMatchupSource } from "./realMatchup";
import { loadGoatIndex, loadMockupCast } from "./realMatchupLoad";
import { loadRealGames } from "./realSchedule";
import { NBA_TEAMS } from "./teams";

/**
 * Both clubs' saved injury reports for the game Health uses: the soonest game
 * that has not started, or the most recent when none is ahead. Only a game that
 * has not started carries the report.
 */
export function loadMockupInjuries(): MockupInjuries[] {
  const games = loadRealGames();
  const index = loadGoatIndex();
  const teams = new Map(NBA_TEAMS.map((team) => [team.abbr, team]));
  return loadMockupCast().flatMap((player): MockupInjuries[] => {
    const team = teams.get(player.teamAbbr);
    if (!team) return [];
    const game = clubGame(games, (row) => row.away.team.abbr === team.abbr || row.home.team.abbr === team.abbr);
    if (!game) {
      return [{ playerId: player.id, away: null, home: null, side: null, gameDate: null, saved: false }];
    }
    const { rosters, injuriesSaved } = buildRealMatchupSource(game, index);
    return [
      {
        playerId: player.id,
        away: { team: game.away.team, entries: rosters.away.injuries },
        home: { team: game.home.team, entries: rosters.home.injuries },
        side: game.away.team.abbr === team.abbr ? "away" : "home",
        gameDate: game.date,
        saved: game.status === "scheduled" && injuriesSaved,
      },
    ];
  });
}
