"use client";

import type { Game } from "@/data/types";
import { travelLine } from "@/lib/map/flightTip";
import { nightSummary } from "@/lib/research/broadcast/nightSummary";
import type { BroadcastView } from "../broadcastParams";
import { MapViewSwitch } from "./MapViewSwitch";

/** The night in one line above the board: how many games, the first tip, the chosen trip, and the way into the full map. */
export function BroadcastMapBand({ games, game, onView }: { games: readonly Game[]; game: Game; onView: (view: BroadcastView) => void }) {
  const travel = travelLine(game);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 pt-3 sm:px-4">
      <p className="min-w-0 text-label text-fg-soft tabular-nums">
        {nightSummary(games)}
        {travel ? ` · ${travel}` : ""}
      </p>
      <MapViewSwitch view="board" onView={onView} className="sm:ml-auto" />
    </div>
  );
}
