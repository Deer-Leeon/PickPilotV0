"use client";

import { useState } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { formatPercent } from "@/lib/format";
import { studioDisplay } from "./StudioParts";
import { compareRoster, type StudioRosterPlayer } from "./studioPlayer";
import { cn } from "@/lib/cn";

/** The night's players, filtered by the game pill and a name search. */
export function StudioPlayerRosterRail({
  players,
  playerId,
  onSelect,
}: {
  players: readonly StudioRosterPlayer[];
  playerId: string | null;
  onSelect: (playerId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const ranked = [...players].sort(compareRoster);
  const shown = needle ? ranked.filter((player) => player.name.toLowerCase().includes(needle)) : ranked;
  return (
    <aside className="flex w-full shrink-0 flex-col border-white/[0.08] bg-[#0E1117] lg:h-full lg:w-[220px] lg:border-r">
      <div className="border-b border-white/10 px-3 py-3">
        <h2 className={cn(studioDisplay, "text-[15px] leading-none font-bold text-white uppercase")}>Tonight&apos;s players</h2>
        <div className="relative mt-3">
          <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-warm-muted">
            <circle cx="7" cy="7" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.2 10.2 L13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search players"
            aria-label="Search players"
            className="w-full rounded-lg bg-white/[0.04] py-1.5 pr-2 pl-7 text-[12px] text-white outline-none placeholder:text-warm-muted"
          />
        </div>
      </div>
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
        {shown.map((player) => {
          const selected = player.id === playerId;
          const rate = player.sample && player.hits !== null && player.sample > 0 ? player.hits / player.sample : null;
          return (
            <li key={player.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(player.id)}
                className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left", selected ? "border-l-2 border-amber-400 bg-amber-500/10" : "border-l-2 border-transparent hover:bg-white/[0.04]")}
              >
                <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-8!" />
                <span className="min-w-0 flex-1">
                  <span className={cn(studioDisplay, "block truncate text-[15px] leading-none font-bold text-white")}>{player.name}</span>
                  <span className="mt-1 block text-[11px] text-warm-muted">{player.teamAbbr} · {player.position}</span>
                </span>
                {rate !== null && player.grade ? (
                  <span className="flex shrink-0 items-center gap-1 text-[10px] text-warm tabular-nums">
                    {formatPercent(rate)}
                    <GradeBadge grade={player.grade} />
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
