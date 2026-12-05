"use client";

import { useState } from "react";
import { BroadcastMap } from "@/components/research/map/BroadcastMap";
import { MapGameCard } from "@/components/research/map/MapGameCard";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate } from "@/data/types";
import { studioMapOddsLook } from "../shared/OddsButton";
import { useMatchupHref } from "../shared/useMatchupHref";
import { useStudioMatchup } from "../studioParams";
import { StudioMapList } from "./StudioMapList";

/** The night on a map. It fills the window and does not scroll. */
export function StudioMapScreen({ league, dates, games }: { league: League; dates: readonly SlateDate[]; games: readonly Game[] }) {
  const { selectedDate, today, night, gameId, selectGame } = useStudioMatchup(dates, games);
  const game = night.find((entry) => entry.id === gameId);
  const [litId, setLitId] = useState<string | null>(null);
  const matchupHref = useMatchupHref(league.id);
  const dated = selectedDate !== today ? selectedDate : undefined;

  const href = (entry: (typeof night)[number]) => matchupHref(entry, dated, night[0]?.id);

  return (
    <section aria-label="The night on a map" className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
      {game ? (
        <>
          <StudioMapList
            league={league.id}
            games={night}
            selectedId={game.id}
            litId={litId}
            onSelect={selectGame}
            onLight={setLitId}
            matchupHref={href}
          />
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            <BroadcastMap games={night} selectedId={game.id} onSelectGame={selectGame} litId={litId} onLight={setLitId} className="min-h-0 flex-1" />
            <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 px-4 sm:px-6">
              <MapGameCard league={league.id} look={studioMapOddsLook} compact game={game} matchupHref={href(game)} className="pointer-events-auto" />
            </div>
          </div>
        </>
      ) : (
        <EmptyState className="m-4" title="No games posted" description="The map fills in once the books post a slate." />
      )}
    </section>
  );
}
