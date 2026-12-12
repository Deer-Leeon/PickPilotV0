import type { Game, InjuryReportEntry, RealMatchupSource, Team } from "../../types";
import { absenceMinutes } from "@/lib/research/availability";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import injuries from "./real-injuries.json";
import lineups from "./real-lineups.json";
import logs from "./real-player-games.json";
import { headshotFor } from "./headshots";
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

const injuriesByGames = new WeakMap<readonly Game[], { away: InjuryReportEntry[]; home: InjuryReportEntry[] }[]>();

/**
 * Injury chips for the Games board. Finals stay empty. Reads the saved report
 * and the box-score minutes, and not the props or shot files.
 */
export function loadScheduledInjuries(games: readonly Game[], season: SeasonYear = DEFAULT_SEASON): { away: InjuryReportEntry[]; home: InjuryReportEntry[] }[] {
  const saved = injuriesByGames.get(games);
  if (saved) return saved;
  const index = loadGoatIndex();
  const cards = games.map((game) =>
    game.status === "scheduled"
      ? { away: injuryCards(game.away.team, index, season), home: injuryCards(game.home.team, index, season) }
      : { away: [], home: [] },
  );
  injuriesByGames.set(games, cards);
  return cards;
}

function injuryCards(team: Team, index: GoatIndex, season: SeasonYear): InjuryReportEntry[] {
  return (index.injuries.get(team.abbr) ?? []).map((entry) => ({
    id: `inj-${entry.playerId}`,
    teamId: team.id,
    playerName: entry.name,
    position: entry.position === "C" ? "C" : entry.position.startsWith("G") ? "G" : "F",
    status: entry.status,
    injury: entry.description,
    impactNote: null,
    headshotKey: headshotFor(entry.playerId, entry.name),
    minutes: absenceMinutes(index.logs.get(entry.playerId) ?? [], season),
  }));
}
