"use client";

import type { MouseEvent } from "react";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import type { FlightArc } from "@/lib/map/projection";
import { matchesSlateFilter, type SlateFilter } from "@/lib/research/broadcast/slateFilter";
import type { MapIds } from "./BroadcastMap";
import { byMouse } from "./byMouse";

interface MapFlightsProps {
  games: readonly Game[];
  /** Drawn in order, so the lit and the chosen flight come last and sit on top. */
  flights: readonly FlightArc[];
  selectedId: string | null;
  litId: string | null;
  filter: SlateFilter;
  ids: MapIds;
  onSelectGame: (gameId: string) => void;
  onLight: (gameId: string | null) => void;
  onPoint: (event: MouseEvent<SVGGElement>, target: { gameId: string }) => void;
  onLeave: () => void;
}

/** One curved flight per game, from the visitor to the home floor, each a button that chooses its game. */
export function MapFlights({ games, flights, selectedId, litId, filter, ids, onSelectGame, onLight, onPoint, onLeave }: MapFlightsProps) {
  return flights.map((flight) => {
    const selected = flight.gameId === selectedId;
    const lit = flight.gameId === litId;
    const bright = selected || lit;
    const moving = lit || selected;
    const game = games.find((entry) => entry.id === flight.gameId);
    const dim = game !== undefined && !bright && !matchesSlateFilter(game, filter);
    return (
      <g
        key={flight.gameId}
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        aria-label={`${flight.awayAbbr} at ${flight.homeAbbr}`}
        onPointerEnter={(event) => byMouse(event) && onLight(flight.gameId)}
        onPointerMove={(event) => byMouse(event) && onPoint(event, { gameId: flight.gameId })}
        onPointerLeave={(event) => {
          if (!byMouse(event)) return;
          onLight(null);
          onLeave();
        }}
        // Only the keyboard's focus lights a flight. A tap focuses it too, and lighting it then redraws it under the finger, which Safari takes as the whole tap.
        onFocus={(event) => event.currentTarget.matches(":focus-visible") && onLight(flight.gameId)}
        onBlur={() => onLight(null)}
        onClick={() => onSelectGame(flight.gameId)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onSelectGame(flight.gameId);
        }}
        className={cn(
          // Focus lights the flight, which is its focus mark.
          "cursor-pointer outline-none",
          bright ? "text-accent" : "text-fg-muted",
          bright ? undefined : dim ? "opacity-15" : "opacity-30 hover:opacity-100",
        )}
      >
        {/* The band a tap or the pointer hits, the same width on screen at any size or zoom. */}
        <path d={flight.path} stroke="transparent" strokeWidth="18" vectorEffect="non-scaling-stroke" fill="none" />
        <path
          d={flight.path}
          fill="none"
          stroke={bright ? `url(#${ids.gold})` : "currentColor"}
          strokeWidth={bright ? 2.5 : 1.5}
          strokeLinecap="butt"
          filter={bright ? `url(#${ids.glow})` : undefined}
          strokeDasharray={moving ? "5 4" : undefined}
          className={moving ? "animate-flight motion-reduce:animate-none" : undefined}
        />
        <path
          d="M -6 -2.2 L 0 0 L -6 2.2 Z"
          transform={`translate(${flight.arrow.x} ${flight.arrow.y}) rotate(${flight.arrow.degrees})`}
          fill={bright ? "var(--color-flight)" : "currentColor"}
        />
      </g>
    );
  });
}
