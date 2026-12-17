import type { Game, GameMatchup, LeaderRow, PlayerResearch, TeamProfile } from "../../types";
import { teamBoxLines, teamProfiles } from "@/lib/research/teamProfiles";
import type { TeamBoxLine } from "@/lib/research/team/teamLog";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import advanced from "./real-advanced.json";
import averages from "./real-team-averages.json";
import logs from "./real-player-games.json";
import props from "./real-props.json";
import zones from "./real-shot-zones.json";
import type { SavedAdvanced, SavedProp, SavedShotZone, SavedTeamAverage } from "./realGoatFeeds";
import type { SavedPlayerGame } from "./realGoat";
import { loadGoatIndex } from "./realMatchupLoad";
import { buildRealLeaders, buildRealMatchups, buildRealResearch, type RealResearchInput } from "./realResearch";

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

const profilesBySeason = new Map<SeasonYear, Map<string, TeamProfile>>();
const boxesBySeason = new Map<SeasonYear, TeamBoxLine[]>();
const researchByPlayer = new Map<string, PlayerResearch | null>();
const matchupsByGames = new Map<string, GameMatchup[]>();

/** Box-score points, rebounds and assists for each club-game. Built once. */
export function loadTeamBoxLines(season: SeasonYear = DEFAULT_SEASON): TeamBoxLine[] {
  const saved = boxesBySeason.get(season);
  if (saved) return saved;
  const lines = teamBoxLines(loadRealResearchInput().logs, season);
  boxesBySeason.set(season, lines);
  return lines;
}

export function loadRealProfiles(season: SeasonYear = DEFAULT_SEASON): Map<string, TeamProfile> {
  const saved = profilesBySeason.get(season);
  if (saved) return saved;
  const input = loadRealResearchInput();
  const profiles = teamProfiles(input.averages, input.logs, input.advanced, season);
  profilesBySeason.set(season, profiles);
  return profiles;
}

export function loadRealResearch(game: Game, playerId: string): PlayerResearch | null {
  const key = `${game.date}|${game.id}|${playerId}`;
  if (researchByPlayer.has(key)) return researchByPlayer.get(key) ?? null;
  const research = buildRealResearch(game, playerId, loadRealResearchInput());
  researchByPlayer.set(key, research);
  return research;
}

export function loadRealMatchups(games: readonly Game[]): GameMatchup[] {
  const key = games.map((game) => `${game.date}|${game.id}`).join("|");
  const saved = matchupsByGames.get(key);
  if (saved) return saved;
  const matchups = buildRealMatchups(games, loadRealResearchInput());
  matchupsByGames.set(key, matchups);
  return matchups;
}

export function loadRealLeaders(games: readonly Game[]): LeaderRow[] {
  return buildRealLeaders(games, loadRealResearchInput());
}

let playerNights: ReadonlySet<string> | null = null;

/** Dates that have a saved lineup or a saved prop. A schedule night is not enough. */
export function savedPlayerNightDates(): ReadonlySet<string> {
  if (playerNights) return playerNights;
  const dates = new Set<string>();
  const input = loadRealResearchInput();
  for (const lineup of input.index.lineups.values()) {
    if (lineup.awayPlayers.length > 0 || lineup.homePlayers.length > 0) dates.add(lineup.date);
  }
  for (const prop of input.props) dates.add(prop.date);
  playerNights = dates;
  return playerNights;
}
