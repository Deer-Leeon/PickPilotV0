import type { GameLineOffer, GameRosters, InjuryReportEntry, RotationPlayer, TeamProfile } from "@/data/types";

export interface StudioTeamSlice {
  profile: TeamProfile;
}

export interface StudioDuelist {
  player: RotationPlayer;
  /** The out teammate's note, when this player's research names one. */
  boost: string | null;
}

export interface StudioMatchupBundle {
  gameId: string;
  rosters: GameRosters;
  awayInjuries: InjuryReportEntry[];
  homeInjuries: InjuryReportEntry[];
  awayStarters: StudioDuelist[];
  homeStarters: StudioDuelist[];
  awayBench: StudioDuelist[];
  homeBench: StudioDuelist[];
  awayTeam: StudioTeamSlice | null;
  homeTeam: StudioTeamSlice | null;
  spread: GameLineOffer[];
  total: GameLineOffer[];
  derivatives: GameLineOffer[];
}

/** Everyone in the game's rotation, so an injury note can be matched to the teammate it names. */
export function rotationNames(bundle: StudioMatchupBundle): { id: string; name: string }[] {
  return [...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench].map((entry) => ({
    id: entry.player.player.id,
    name: entry.player.player.name,
  }));
}
