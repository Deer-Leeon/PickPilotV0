import type { GameLineOffer, InjuryReportEntry, RotationPlayer, TeamProfile } from "@/data/types";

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
