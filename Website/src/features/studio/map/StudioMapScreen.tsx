"use client";

import { useState } from "react";
import { BroadcastMap } from "@/components/research/map/BroadcastMap";
import { MapGameCard } from "@/components/research/map/MapGameCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Game, League, SlateDate } from "@/data/types";
import { routes } from "@/lib/routes";
import { DataAge } from "../shared/DataAge";
import { studioMapOddsLook } from "../shared/OddsButton";
import { useMatchupHref } from "../shared/useMatchupHref";
import { useLoadedMatchup, useStampStudio, useStudioMapView, type StudioMapView } from "../studioParams";
import { StudioMapList } from "./StudioMapList";
import { StudioMapSheet } from "./StudioMapSheet";

const VIEW_OPTIONS: readonly { value: StudioMapView; label: string }[] = [
  { value: "list", label: "List" },
  { value: "map", label: "Map" },
];

/**
 * The night on a map. It fills the window and does not scroll. On a phone the
 * list of games and the map take turns, and the chosen game's card sits under the map.
 */
export function StudioMapScreen({ league, dates, games }: { league: League; dates: readonly SlateDate[]; games: readonly Game[] }) {
  const { selectedDate, today, night, gameId, selectGame } = useLoadedMatchup(dates, games);
  const { view, setView } = useStudioMapView();
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const game = gameId !== dismissedId ? night.find((entry) => entry.id === gameId) : undefined;
  const chosenId = game?.id ?? null;
  const [litId, setLitId] = useState<string | null>(null);
  const matchupHref = useMatchupHref(league.id);
  const stamp = useStampStudio();
  const dated = selectedDate !== today ? selectedDate : undefined;
  const firstId = night[0]?.id;

  const href = (entry: (typeof night)[number]) => matchupHref(entry, dated, firstId);
  const gameHref = (id: string) => stamp(routes.studioMap(league.id, dated, id === firstId ? undefined : id));
  const choose = (next: string) => {
    setDismissedId(null);
    selectGame(next);
  };

  return (
    <section data-map-night="" aria-label="The night on a map" className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
      {night.length > 0 ? (
        <>
          <div data-map-switch="" className="flex shrink-0 px-4 py-0.5 md:hidden">
            <SegmentedControl label="Show" options={VIEW_OPTIONS} value={view} onChange={setView} font="sans" />
          </div>
          <StudioMapList
            league={league.id}
            games={night}
            selectedId={chosenId}
            litId={litId}
            shown={view === "list"}
            onSelect={choose}
            onLight={setLitId}
            matchupHref={href}
            gameHref={(entry) => gameHref(entry.id)}
          />
          <div data-map-pane="map" className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            <BroadcastMap games={league.id === "cbb" ? [] : night} selectedId={chosenId} onSelectGame={choose} gameHref={gameHref} onLight={setLitId} zoomable className="min-h-0 flex-1" />
            {game ? (
              <>
                <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 hidden px-4 sm:px-6 md:block">
                  <MapGameCard league={league.id} look={studioMapOddsLook} compact game={game} matchupHref={href(game)} age={<DataAge kind="odds" games={[game]} className="mt-1" />} className="pointer-events-auto" />
                </div>
                <StudioMapSheet game={game} matchupHref={href(game)} onDismiss={() => setDismissedId(game.id)} className="md:hidden" />
              </>
            ) : null}
          </div>
        </>
      ) : (
        <EmptyState className="m-4" title="No games posted" description="The map fills in once the books post a slate." />
      )}
    </section>
  );
}
