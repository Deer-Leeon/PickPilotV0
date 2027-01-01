import type { BoardPlayer, Game, GameMatchup, GameRoster, NightMatchup, PlayerResearch, RotationPlayer, TeamProfile } from "@/data/types";
import type { PackedBoardRow } from "./boardRowPack";

/** One player's research for one night. The game and its rosters are in the night's file, so they are not repeated here. */
export type PlayerFile = Omit<PlayerResearch, "game" | "rosters"> & { gameId: string };

/** One night's board, and where each player's research is. */
export interface PlayerNightFile {
  games: Game[];
  matchups: NightMatchup[];
  rows: PackedBoardRow[];
  /** Each player's file name. A player with no research is absent. */
  players: Record<string, string>;
  /** Who the court draws across from each player. */
  partners: Record<string, string>;
}

/** The night on its way to a page, without anyone's research. */
export type PlayerNightBoard = Pick<PlayerNightFile, "games" | "matchups" | "rows">;

/** A night's game without the averages and team figures only Matchup draws, from its own file. */
export function nightMatchup({ rosters, comparison, ...rest }: GameMatchup): NightMatchup {
  const player = ({ averages, samples, ...entry }: RotationPlayer): BoardPlayer => {
    void averages;
    void samples;
    return entry;
  };
  const side = (roster: GameRoster) => ({ ...roster, starters: roster.starters.map(player), bench: roster.bench.map(player) });
  const defense = ({ season }: TeamProfile) => ({ season: { radar: { def: season.radar.def } } });
  return { ...rest, comparison: comparison && { away: defense(comparison.away), home: defense(comparison.home) }, rosters: { ...rosters, away: side(rosters.away), home: side(rosters.home) } };
}

export function toPlayerFile(research: PlayerResearch): PlayerFile {
  const { game, rosters, ...rest } = research;
  void rosters;
  return { ...rest, gameId: game.id };
}

/** Put the night's game and rosters back. Null when the file belongs to another night. */
export function fromPlayerFile(file: PlayerFile, night: { games: readonly Game[]; matchups: readonly NightMatchup[] }): PlayerResearch | null {
  const { gameId, ...rest } = file;
  const game = night.games.find((entry) => entry.id === gameId);
  const rosters = night.matchups.find((entry) => entry.rosters.gameId === gameId)?.rosters;
  return game && rosters ? { ...rest, olderLog: rest.olderLog ?? [], game, rosters } : null;
}

/** The files one player's chart needs: his, then the player across from him. */
export function playerFileNames(night: Pick<PlayerNightFile, "players" | "partners">, playerId: string): string[] {
  const partner = night.partners[playerId];
  return [playerId, ...(partner ? [partner] : [])].flatMap((id) => night.players[id] ?? []);
}
