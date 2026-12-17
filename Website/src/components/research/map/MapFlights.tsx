"use client";

import type { MouseEvent } from "react";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import type { FlightArc } from "@/lib/map/projection";
import { matchesSlateFilter, type SlateFilter } from "@/lib/research/broadcast/slateFilter";
import type { MapIds } from "./BroadcastMap";
import { byMouse } from "./byMouse";
import { chooseFromKey } from "./chooseGame";
import { MapLink } from "./MapLink";

interface MapFlightsProps {
  games: readonly Game[];
  /** Drawn in order, so the chosen flight comes last and sits on top. */
  flights: readonly FlightArc[];
  selectedId: string | null;
  filter: SlateFilter;
  ids: MapIds;
  onSelectGame: (gameId: string) => void;
  /** Address that chooses this game. The night's first game leaves `game` out. */
  gameHref: (gameId: string) => string;
  onLight: (gameId: string | null) => void;
  onPoint: (event: MouseEvent<SVGElement>, target: { gameId: string }) => void;
  onLeave: () => void;
}

/** One curved flight per game, from the visitor to the home floor, each a button that chooses its game. */
export function MapFlights({ games, flights, selectedId, filter, ids, onSelectGame, gameHref, onLight, onPoint, onLeave }: MapFlightsProps) {
  return flights.map((flight) => {
    const selected = flight.gameId === selectedId;
    const bright = selected;
    const game = games.find((entry) => entry.id === flight.gameId);
    const dim = game !== undefined && !bright && !matchesSlateFilter(game, filter);
    const choose = () => onSelectGame(flight.gameId);
    return (
      <MapLink
        key={flight.gameId}
        href={gameHref(flight.gameId)}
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
        onClick={(event) => openPlayerClick(event, choose)}
        onKeyDown={(event) => chooseFromKey(event, choose)}
        className={cn("cursor-pointer outline-none", bright ? "text-accent" : dim ? "opacity-40" : undefined)}
      >
        {/* The band a tap or the pointer hits, and the green line on it, keep their width on screen at any size or zoom. */}
        <path d={flight.path} stroke="transparent" strokeWidth="18" vectorEffect="non-scaling-stroke" fill="none" />
        {bright ? (
          <path
            d={flight.path}
            fill="none"
            stroke="var(--color-good)"
            strokeOpacity={0.35}
            strokeWidth={5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        <path
          d={flight.path}
          fill="none"
          stroke={bright ? "var(--color-good-fg)" : "var(--color-fg)"}
          strokeWidth={bright ? 2.5 : 2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          filter={bright ? `url(#${ids.glow})` : undefined}
          pathLength={bright ? 100 : undefined}
          strokeDasharray={bright ? "16 84" : undefined}
          className={bright ? "animate-flight" : undefined}
        />
        <path
          d="M -6 -2.2 L 0 0 L -6 2.2 Z"
          transform={`translate(${flight.arrow.x} ${flight.arrow.y}) rotate(${flight.arrow.degrees})`}
          fill={bright ? "var(--color-good-fg)" : "var(--color-fg)"}
        />
      </MapLink>
    );
  });
}
