"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { SheetPicker } from "@/components/ui/SheetPicker";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { rosterHitRate, type StudioRosterPlayer } from "@/lib/research/studio/studioPlayer";
import { card } from "../shared/styles";
import { StudioRosterList } from "./StudioRosterList";

/**
 * Below 1024px, where the rail would squeeze the chart: one row naming the
 * player in front, with a button that opens the night's players as a sheet.
 * It scrolls away with the research, so the chart gets the screen.
 */
export function StudioPlayerPicker({
  players,
  player,
  onSelect,
}: {
  players: readonly StudioRosterPlayer[];
  player: StudioRosterPlayer | null;
  onSelect: (playerId: string) => void;
}) {
  const rate = player ? rosterHitRate(player) : null;
  return (
    <SheetPicker
      className={cn(card, "mb-3 px-3 py-2.5 lg:hidden")}
      title="Tonight's players"
      actionLabel={player ? "Change player" : "Choose a player"}
      disabled={players.length === 0}
      summary={
        player ? (
          <>
            <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-9!" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-semibold text-fg">{player.name}</p>
              <p className="flex items-center gap-1.5 text-label text-fg-muted">
                <span>
                  {player.teamAbbr} · {player.position}
                </span>
                {rate !== null && player.grade ? (
                  <>
                    <span className="text-fg-soft tabular-nums">{formatPercent(rate)}</span>
                    <GradeBadge grade={player.grade} />
                  </>
                ) : null}
              </p>
            </div>
          </>
        ) : (
          <p className="min-w-0 flex-1 text-body text-fg-muted">No player chosen</p>
        )
      }
    >
      {(close) => (
        <div className="flex min-h-0 flex-1 flex-col pt-3">
          <StudioRosterList
            players={players}
            playerId={player?.id ?? null}
            onSelect={(id) => {
              close();
              onSelect(id);
            }}
            className="min-h-0 flex-1 overflow-y-auto"
          />
        </div>
      )}
    </SheetPicker>
  );
}
