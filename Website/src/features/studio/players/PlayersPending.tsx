"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { Skeleton } from "@/components/ui/Skeleton";
import type { SlateDate } from "@/data/types";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import type { PendingPlayer } from "./pendingPlayer";

/** The night the address named, while that night's roster is still on the way. */
export function PlayersPending({
  dates,
  selectedDate,
  onSelectDate,
  player,
  board,
}: {
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  player: PendingPlayer | null;
  /** True when the address names no player, so the board is what is loading. */
  board: boolean;
}) {
  return (
    <div data-player-pending="" className="@container/page flex min-h-0 min-w-0 flex-1 flex-col font-sans [&_.font-mono]:font-sans">
      <StudioPageHeader
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        player={board ? null : (player?.name ?? null)}
        playerFrom="lg"
      />
      <div data-page-scroller className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-inset">
        {board ? <PendingBoard /> : <PlayersPendingChart player={player} />}
      </div>
    </div>
  );
}

function PendingBoard() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-16 w-full rounded-xl" />
    </div>
  );
}

/** The named person and a loading chart, without the page header. */
export function PlayersPendingChart({ player }: { player: PendingPlayer | null }) {
  return (
    <div className="flex flex-1 flex-col @3xl:min-h-0 @3xl:flex-row">
      <aside className="hidden shrink-0 flex-col gap-2 bg-card p-3 @3xl:flex @3xl:w-72" aria-hidden="true">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </aside>
      <div className="@container min-w-0 flex-1 p-4 @3xl:overflow-y-auto sm:p-5">
        <div className="flex flex-col gap-6">
          {player ? (
            <header>
              <div className="flex min-w-0 items-center gap-4">
                <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12 shrink-0" />
                <div className="min-w-0">
                  <h2 className="min-w-0 font-display text-title font-bold tracking-tight break-words text-fg">{player.name}</h2>
                  {player.position ? <p className="text-label text-fg-muted">{player.position}</p> : null}
                </div>
              </div>
            </header>
          ) : (
            <div role="status" aria-label="Loading">
              <Skeleton className="h-12 w-64 max-w-full rounded-lg" />
            </div>
          )}
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
