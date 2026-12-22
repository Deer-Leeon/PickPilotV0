"use client";

import { useEffect, useRef } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import { lastName } from "@/lib/format";
import type { MockupCastPlayer } from "@/lib/research/studio/mockupCast";

/**
 * The radio strip of five players. The checked radio picks the sheet through CSS,
 * so the strip works before the page hydrates.
 */
export function MockupPlayerStrip({
  cast,
  playerId,
  onSelect,
}: {
  cast: readonly MockupCastPlayer[];
  playerId: string;
  onSelect: (id: string) => void;
}) {
  const players = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const input = players.current?.querySelector<HTMLInputElement>(`input[value="${CSS.escape(playerId)}"]`);
    if (input && !input.checked) input.checked = true;
  }, [playerId]);
  if (cast.length === 0) return <p className="text-body text-fg-muted">No saved games for this season.</p>;
  return (
    <SideScroller>
      <div ref={players} role="radiogroup" aria-label="Players" className="flex w-max gap-2 pb-1">
        {cast.map((player) => (
          <label
            key={player.id}
            className={cn(
              "tap-target relative flex max-sm:min-h-11 max-sm:min-w-11 shrink-0 flex-col items-center gap-1 rounded-xl bg-raised px-2 py-1.5 text-fg-muted",
              "hover:text-fg active:bg-tint",
              "has-[:checked]:!bg-selected has-[:checked]:!text-selected-fg",
            )}
          >
            <input
              type="radio"
              name="mockup-player"
              value={player.id}
              defaultChecked={player.id === playerId}
              onChange={() => onSelect(player.id)}
              className="absolute inset-0 cursor-pointer appearance-none"
            />
            <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="pointer-events-none size-8" />
            <span className="pointer-events-none text-caption font-medium whitespace-nowrap">{lastName(player.name)}</span>
          </label>
        ))}
      </div>
    </SideScroller>
  );
}
