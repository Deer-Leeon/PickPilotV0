"use client";

import { useId, useState, type MouseEvent } from "react";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { flightArcs, MAP_VIEW, stateOutlines } from "@/lib/map/projection";
import { matchesSlateFilter, type SlateFilter } from "@/lib/research/broadcast/slateFilter";
import { MapArenas } from "./MapArenas";
import { MapTips, type MapPointer } from "./MapTips";

interface BroadcastMapProps {
  games: readonly Game[];
  /** Null when no game is chosen: no flight is lit. */
  selectedId: string | null;
  onSelectGame: (gameId: string) => void;
  /** The game lit from the board or the map, drawn bright and moving. */
  litId?: string | null;
  onLight?: (gameId: string | null) => void;
  /** Games outside this filter stay on the map, drawn quieter. */
  filter?: SlateFilter;
  className?: string;
}

const noLight = () => {};

/**
 * State outlines, every arena, and one curved flight from each visitor to the
 * home floor. At rest the flights are dim and still; the chosen one is lit,
 * and the one lit from the board or the map moves.
 */
export function BroadcastMap({ games, selectedId, onSelectGame, litId = null, onLight = noLight, filter = "all", className }: BroadcastMapProps) {
  const ids = useMapIds();
  const flights = [...flightArcs(games)].sort((a, b) => rank(a.gameId) - rank(b.gameId));
  const [pointer, setPointer] = useState<MapPointer | null>(null);

  function rank(gameId: string) {
    return gameId === litId ? 2 : gameId === selectedId ? 1 : 0;
  }

  const point = (event: MouseEvent<SVGGElement>, target: { gameId: string } | { abbr: string }) => {
    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!bounds) return;
    setPointer({ x: event.clientX - bounds.left + 14, y: event.clientY - bounds.top + 14, ...target });
  };

  return (
    <div className={cn("relative min-h-0 flex-1 overflow-hidden", className)}>
      <svg
        viewBox={`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`}
        className="h-full w-full"
        role="img"
        aria-label="Tonight's games on a map of the United States"
      >
        <defs>
          <pattern id={ids.grid} width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
          </pattern>
          <radialGradient id={ids.spot} cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.05)" />
            <stop offset="70%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
          <linearGradient id={ids.gold} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--color-flight-deep)" />
            <stop offset="100%" stopColor="var(--color-flight)" />
          </linearGradient>
          <filter id={ids.glow} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width={MAP_VIEW.width} height={MAP_VIEW.height} className="fill-stage" />
        <rect width={MAP_VIEW.width} height={MAP_VIEW.height} fill={`url(#${ids.spot})`} />
        <rect width={MAP_VIEW.width} height={MAP_VIEW.height} fill={`url(#${ids.grid})`} />
        {stateOutlines.map((outline) => (
          <path key={outline.slice(0, 24)} d={outline} fill="var(--color-map-land)" stroke="var(--color-map-line)" strokeWidth="1" />
        ))}
        {flights.map((flight) => {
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
              onMouseEnter={() => onLight(flight.gameId)}
              onMouseMove={(event) => point(event, { gameId: flight.gameId })}
              onMouseLeave={() => {
                onLight(null);
                setPointer(null);
              }}
              onFocus={() => onLight(flight.gameId)}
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
              <path d={flight.path} stroke="transparent" strokeWidth="14" fill="none" />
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
        })}
        <MapArenas
          games={games}
          selectedId={selectedId}
          filter={filter}
          onSelectGame={onSelectGame}
          onLight={onLight}
          onPoint={point}
          onLeave={() => setPointer(null)}
        />
      </svg>
      <MapTips games={games} selectedFlight={flights.find((flight) => flight.gameId === selectedId)} pointer={pointer} />
    </div>
  );
}

/** Definition ids of this map alone, so two maps on a page never share a gradient. */
function useMapIds() {
  const base = `map${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return { grid: `${base}-grid`, spot: `${base}-spot`, gold: `${base}-gold`, glow: `${base}-glow` };
}
