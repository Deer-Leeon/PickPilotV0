import type { ClubBenchDepth, ClubShare, Game, GameLineOffer, GameRoster, GameRosters, InjuryReportEntry, RealMatchupSource, RotationPlayer, Team, TeamProfile } from "@/data/types";
import type { NbaGameLiveLineup } from "@/lib/research/studio/nbaGameLive";

export interface StudioTeamSlice {
  profile: TeamProfile;
}

export interface StudioDuelist {
  player: RotationPlayer;
  /** The out teammate's note, when this player's research names one. */
  boost: string | null;
}

export interface StudioMatchupBundle {
  /** With gameId, which night this roster belongs to. The same teams meet again. */
  date: string;
  gameId: string;
  rosters: GameRosters;
  /** True once the current injury list has been saved. A final still carries none of it. */
  injuriesSaved: boolean;
  /** Whether the saved five actually played. Null when no lineup was saved. */
  lineupSource: "actual" | "projected" | null;
  awayInjuries: InjuryReportEntry[];
  homeInjuries: InjuryReportEntry[];
  awayStarters: StudioDuelist[];
  homeStarters: StudioDuelist[];
  awayBench: StudioDuelist[];
  homeBench: StudioDuelist[];
  awayTeam: StudioTeamSlice | null;
  homeTeam: StudioTeamSlice | null;
  /** Each club's starters against bench before tip. Null when none was loaded. */
  depth: { away: ClubBenchDepth; home: ClubBenchDepth } | null;
  /** Each club's Scoring share from boxes before tip. Null when none was loaded. */
  share: { away: ClubShare; home: ClubShare } | null;
  spread: GameLineOffer[];
  total: GameLineOffer[];
  derivatives: GameLineOffer[];
}

const duelist = (player: RotationPlayer): StudioDuelist => ({ player, boost: null });

/** True when Injuries draws the report: a game that has not started, with the list saved. */
export function injuryReportShown(game: Pick<Game, "status">, bundle: Pick<StudioMatchupBundle, "injuriesSaved">): boolean {
  return game.status === "scheduled" && bundle.injuriesSaved;
}

/** A matchup with no roster, injuries, or book board. The card's prices still come from the game. */
export function emptyRealBundle(game: Game): StudioMatchupBundle {
  const roster = (team: Team): GameRoster => ({ team, starters: [], bench: [], injuries: [] });
  return {
    date: game.date,
    gameId: game.id,
    injuriesSaved: false,
    lineupSource: null,
    rosters: { gameId: game.id, lineupStatus: "projected", away: roster(game.away.team), home: roster(game.home.team) },
    awayInjuries: [],
    homeInjuries: [],
    awayStarters: [],
    homeStarters: [],
    awayBench: [],
    homeBench: [],
    awayTeam: null,
    homeTeam: null,
    depth: null,
    share: null,
    spread: [],
    total: [],
    derivatives: [],
  };
}

/** The saved lineup and samples, with team efficiency left off. Its ranks were not in the pull. */
export function bundleFromSource(game: Game, source: RealMatchupSource): StudioMatchupBundle {
  const { away, home } = source.rosters;
  return {
    ...emptyRealBundle(game),
    injuriesSaved: source.injuriesSaved,
    lineupSource: source.lineupSource,
    rosters: source.rosters,
    awayInjuries: away.injuries,
    homeInjuries: home.injuries,
    awayStarters: away.starters.map(duelist),
    homeStarters: home.starters.map(duelist),
    awayBench: away.bench.map(duelist),
    homeBench: home.bench.map(duelist),
  };
}

/** One bundle per game. A game with no saved roster stays empty. */
export function bundlesFor(games: readonly Game[], sources: readonly RealMatchupSource[]): StudioMatchupBundle[] {
  return games.map((game, index) => {
    const source = sources[index];
    return source ? bundleFromSource(game, source) : emptyRealBundle(game);
  });
}

/** The saved lineup as the Game card reads it. Null when none was saved. */
export function nbaGameLiveLineup(bundle: StudioMatchupBundle): NbaGameLiveLineup | null {
  if (!bundle.lineupSource) return null;
  const side = (starters: readonly StudioDuelist[], bench: readonly StudioDuelist[]) =>
    [...starters, ...bench].map((entry) => ({ name: entry.player.player.name, starter: entry.player.player.role === "starter" }));
  return {
    source: bundle.lineupSource,
    awayPlayers: side(bundle.awayStarters, bundle.awayBench),
    homePlayers: side(bundle.homeStarters, bundle.homeBench),
  };
}

/** Everyone in the game's rotation, so an injury note can be matched to the teammate it names. */
export function rotationNames(bundle: StudioMatchupBundle): { id: string; name: string }[] {
  return [...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench].map((entry) => ({
    id: entry.player.player.id,
    name: entry.player.player.name,
  }));
}
