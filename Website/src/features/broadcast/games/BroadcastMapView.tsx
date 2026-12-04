"use client";

import { TeamLogo } from "@/components/media/TeamLogo";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import type { Game } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { travelLine } from "@/lib/map/flightTip";
import type { SlateFilter } from "@/lib/research/broadcast/slateFilter";
import { BroadcastMap } from "../map/BroadcastMap";
import { MiniFlight } from "../map/MiniFlight";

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
  const travel = travelLine(game);
  return (
    <section aria-label="The night on a map" className="relative flex min-h-[28rem] flex-1 flex-col">
      <BroadcastMap games={games} selectedId={game.id} onSelectGame={onSelectGame} litId={litId} onLight={onLight} filter={filter} className="min-h-72" />
      <div className="w-full p-3 sm:absolute sm:inset-x-0 sm:bottom-3 sm:px-6">
        <article aria-label="Chosen game" className="mx-auto max-w-xl rounded-xl bg-card/90 p-3 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-3">
            <TeamLogo team={game.away.team} className="size-9" />
            <div className="min-w-0 flex-1 text-center">
              <p className="text-body font-semibold text-fg">
                {game.away.team.fullName} at {game.home.team.fullName}
              </p>
              <p className="mt-0.5 text-label text-fg-muted tabular-nums">
                {formatTipTime(game.startsAt)} · {game.network}
              </p>
            </div>
            <TeamLogo team={game.home.team} className="size-9" />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            {travel ? (
              <p className="flex min-w-0 items-center gap-2 text-label text-fg-soft tabular-nums" aria-live="polite">
                <MiniFlight game={game} />
                <span className="min-w-0">{travel}</span>
              </p>
            ) : (
              <span />
            )}
            <ResearchMatchupLink href={matchupHref} />
          </div>
        </article>
      </div>
    </section>
  );
}
