"use client";

import { useState } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatPercent, shortName } from "@/lib/format";
import { explain } from "@/lib/glossary";
import { compareRoster, rosterHitRate, type StudioRosterPlayer } from "@/lib/research/studio/studioPlayer";
import { StudioSearchField } from "../shared/StudioSearchField";
import { fieldLabel } from "../shared/styles";

/**
 * The night's players with a name search, best hit rate first. The name has
 * the row to itself, so it fits the narrow rail; team, position, hit rate and
 * grade sit under it. The caller lets the list scroll under the search.
 */
export function StudioRosterList({
  players,
  playerId,
  onSelect,
  className,
}: {
  players: readonly StudioRosterPlayer[];
  playerId: string | null;
  onSelect: (playerId: string) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const ranked = [...players].sort(compareRoster);
  const shown = needle ? ranked.filter((player) => player.name.toLowerCase().includes(needle)) : ranked;
  return (
    <>
      <div className="shrink-0 px-3 pb-2">
        <p className={fieldLabel}>
          Best <Term {...explain("HIT_RATE")} after=",">hit rate</Term> then <Term {...explain("GRADE")}>grade</Term>
        </p>
        <StudioSearchField value={query} onChange={setQuery} label="Search players" className="mt-2.5" />
      </div>
      <ul className={cn("space-y-0.5 px-1.5 pb-2", className)}>
        {shown.length === 0 ? <li className="px-2 py-6 text-center text-label text-fg-muted">No players match “{query.trim()}”</li> : null}
        {shown.map((player) => {
          const selected = player.id === playerId;
          const rate = rosterHitRate(player);
          return (
            <li key={player.id} {...flashKey(standOutTargets.player(player.id))}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(player.id)}
                title={`${player.name} · ${player.teamAbbr} · ${player.position}`}
                className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors", selected ? "bg-accent-soft" : "hover:bg-raised")}
              >
                <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-8!" />
                <span className="sr-only">
                  {player.name}, {player.teamAbbr} {player.position}
                </span>
                <span aria-hidden="true" className="min-w-0 flex-1">
                  <span className={cn("block truncate text-label font-semibold", selected ? "text-accent-fg" : "text-fg")}>{shortName(player.name)}</span>
                  <span className="flex items-center gap-1.5 text-caption text-fg-muted">
                    <span className="truncate">
                      {player.teamAbbr} · {player.position}
                    </span>
                    {rate !== null && player.grade ? (
                      <>
                        <span className="ml-auto shrink-0 text-fg-soft tabular-nums">{formatPercent(rate)}</span>
                        <GradeBadge grade={player.grade} />
                      </>
                    ) : null}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
