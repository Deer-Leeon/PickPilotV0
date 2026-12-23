import type { Game } from "@/data/types";
import { LAST_EIGHT_GAMES, lastFiveMatchup, type MockupLastFiveClub } from "./mockupLastFive";
import { standingsBeforeMatchup, type MockupStandingClub } from "./mockupStandings";
import { oddsLastEightDaysMatchup, type OddsLastEightDay } from "./oddsLastEightDays";
import { restMatchup, type MockupRestClub } from "./teamRest";

interface Pair<T> {
  away: T;
  home: T;
}

/** What Matchup shows about both clubs from the season before this game. */
export interface MatchupForm {
  lastFive: Pair<MockupLastFiveClub>;
  lastEightDays: Pair<OddsLastEightDay[]>;
  standings: Pair<MockupStandingClub>;
  rest: Pair<MockupRestClub>;
}

/** Worked out on the server, so the page does not carry the season's games. */
export function matchupForm(game: Game, season: readonly Game[], conferences: Readonly<Record<string, "East" | "West">>): MatchupForm {
  const rest = restMatchup(game, season);
  return {
    lastFive: lastFiveMatchup(game, season),
    lastEightDays: oddsLastEightDaysMatchup(rest, lastFiveMatchup(game, season, LAST_EIGHT_GAMES)),
    standings: standingsBeforeMatchup(game, season, conferences),
    rest,
  };
}
