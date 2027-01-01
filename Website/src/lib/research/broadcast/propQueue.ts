import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";

/** The player across from `player` in their game: the one named as their opponent. */
export function opponentOf(player: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): string | null {
  if (!player?.opponentName) return null;
  const game = games.find((item) => item.players.some((entry) => entry.id === player.id));
  return game?.players.find((entry) => entry.name === player.opponentName)?.id ?? null;
}

/** The player lined up across from him. No one, when the lineup does not name an opponent. */
export function comparedPlayer(playerA: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): BroadcastPropPlayer | null {
  const players = games.flatMap((game) => game.players);
  const id = opponentOf(playerA, games);
  return id ? players.find((player) => player.id === id) ?? null : null;
}
