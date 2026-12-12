import type { Game, GameMatchup, LeaderRow, PlayerResearch, TeamProfile } from "../../types";
import { teamProfiles } from "@/lib/research/teamProfiles";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import advanced from "./real-advanced.json";
import averages from "./real-team-averages.json";
import logs from "./real-player-games.json";
import props from "./real-props.json";
import zones from "./real-shot-zones.json";
import type { SavedAdvanced, SavedProp, SavedShotZone, SavedTeamAverage } from "./realGoatFeeds";
import type { SavedPlayerGame } from "./realGoat";
import { loadGoatIndex } from "./realMatchupLoad";
import { buildRealLeaders, buildRealMatchups, buildRealResearch, injuriesFor, type RealResearchInput } from "./realResearch";

let input: RealResearchInput | null = null;

export function loadRealResearchInput(): RealResearchInput {
  input ??= {
    index: loadGoatIndex(),
    logs: logs as SavedPlayerGame[],
    props: props as SavedProp[],
    zones: zones as SavedShotZone[],
    averages: averages as unknown as SavedTeamAverage[],
    advanced: advanced as SavedAdvanced[],
  };
  return input;
}

export function loadRealProfiles(season: SeasonYear = DEFAULT_SEASON): Map<string, TeamProfile> {
  const saved = loadRealResearchInput();
  return teamProfiles(saved.averages, saved.logs, saved.advanced, season);
}

export function loadRealResearch(game: Game, playerId: string): PlayerResearch | null {
  return buildRealResearch(game, playerId, loadRealResearchInput());
}

export function loadRealMatchups(games: readonly Game[]): GameMatchup[] {
  return buildRealMatchups(games, loadRealResearchInput());
}

export function loadRealLeaders(games: readonly Game[]): LeaderRow[] {
  return buildRealLeaders(games, loadRealResearchInput());
}

export function loadRealInjuries(team: Game["away"]["team"]) {
  return injuriesFor(team, loadRealResearchInput());
}
