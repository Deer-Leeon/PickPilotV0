import type { Game, RealMatchupSource } from "../../types";
import injuries from "./real-injuries.json";
import lineups from "./real-lineups.json";
import logs from "./real-player-games.json";
import { buildRealMatchupSource, indexGoat, type GoatIndex } from "./realMatchup";
import type { SavedInjuryReport, SavedLineup, SavedPlayerGame } from "./realGoat";

let cached: GoatIndex | null = null;

export function loadGoatIndex(): GoatIndex {
  cached ??= indexGoat(lineups as SavedLineup[], logs as SavedPlayerGame[], injuries as SavedInjuryReport);
  return cached;
}

/** One roster per game, in the same order. Built once from the saved files. */
export function loadRealMatchupSources(games: readonly Game[]): RealMatchupSource[] {
  const index = loadGoatIndex();
  return games.map((game) => buildRealMatchupSource(game, index));
}
