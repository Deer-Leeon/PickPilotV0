"use client";

import { BroadcastMap } from "@/components/research/map/BroadcastMap";
import { MapGameCard } from "@/components/research/map/MapGameCard";
import type { Game } from "@/data/types";
import type { SlateFilter } from "@/lib/research/broadcast/slateFilter";

interface BroadcastMapViewProps {
  games: readonly Game[];
  game: Game;
  litId: string | null;
  onLight: (gameId: string | null) => void;
  onSelectGame: (gameId: string) => void;
  filter: SlateFilter;
  matchupHref: string;
}

/**
 * The full map under the same summary line as the board, with a small card
 * for the chosen game. The prices stay on the board.
 */
export function BroadcastMapView({ games, game, litId, onLight, onSelectGame, filter, matchupHref }: BroadcastMapViewProps) {
  return (
    <section aria-label="The night on a map" className="relative flex min-h-[28rem] flex-1 flex-col">
      <BroadcastMap games={games} selectedId={game.id} onSelectGame={onSelectGame} litId={litId} onLight={onLight} filter={filter} className="min-h-72" />
      <div className="w-full p-3 sm:absolute sm:inset-x-0 sm:bottom-3 sm:px-6">
        <MapGameCard game={game} matchupHref={matchupHref} />
      </div>
    </section>
  );
}
