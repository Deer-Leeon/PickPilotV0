"use client";

import { useId, useRef, useState, type MouseEvent } from "react";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { collegeFlightArcs, isCollegeNight } from "@/lib/map/collegeMap";
import { flightArcs, MAP_VIEW, stateOutlines } from "@/lib/map/projection";
import type { SlateFilter } from "@/lib/research/broadcast/slateFilter";
import { MapArenas } from "./MapArenas";
import { MapDeparture } from "./MapDeparture";
import { MapFlights } from "./MapFlights";
import { MapTips, type MapPointer } from "./MapTips";
import { MapZoomControls } from "./MapZoomControls";
import { useMapZoom } from "./useMapZoom";

interface BroadcastMapProps {
  games: readonly Game[];
  /** Null when no game is chosen: no flight is lit. */
  selectedId: string | null;
  onSelectGame: (gameId: string) => void;
  /** Address that chooses this game. The night's first game leaves `game` out. */
  gameHref: (gameId: string) => string;
  onLight?: (gameId: string | null) => void;
  /** Games outside this filter stay on the map, drawn quieter. */
  filter?: SlateFilter;
  /** Pinch, drag, the wheel and the zoom buttons zoom into the map, and everything on it grows with it. */
  zoomable?: boolean;
  className?: string;
}

const noLight = () => {};

/**
 * State outlines, every arena, and one curved flight from each visitor to the
 * home floor. A resting flight is a white line. The chosen flight is the one
 * green track, with a bead running to the home floor. Every club playing tonight paints its state. Two clubs
 * in one state split it between their arenas. When zoomable, the
 * states, flights and arenas scale together inside one group.
 */
export function BroadcastMap({ games, selectedId, onSelectGame, gameHref, onLight = noLight, filter = "all", zoomable = false, className }: BroadcastMapProps) {
  const ids = useMapIds();
  const svg = useRef<SVGSVGElement>(null);
  const zoom = useMapZoom(svg, MAP_VIEW, zoomable);
  const flights = [...(isCollegeNight(games) ? collegeFlightArcs(games) : flightArcs(games))].sort((a, b) => rank(a.gameId) - rank(b.gameId));
  const [pointer, setPointer] = useState<MapPointer | null>(null);

  function rank(gameId: string) {
    return gameId === selectedId ? 1 : 0;
  }

  const point = (event: MouseEvent<SVGElement>, target: { gameId: string } | { abbr: string }) => {
    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!bounds) return;
    setPointer({ x: event.clientX - bounds.left + 14, y: event.clientY - bounds.top + 14, ...target });
  };

  return (
    <div className={cn("relative min-h-0 flex-1 overflow-hidden", className)}>
      <svg
        ref={svg}
        viewBox={`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`}
        className={cn("h-full w-full", zoomable && "touch-none")}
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
        <g transform={`translate(${zoom.view.x} ${zoom.view.y}) scale(${zoom.view.k})`}>
          {stateOutlines.map((outline) => (
            <path key={outline.slice(0, 24)} d={outline} fill="var(--color-map-land)" stroke="var(--color-map-line)" strokeWidth="1" />
          ))}
          <MapDeparture games={games} selectedId={selectedId} clipId={ids.depart} onSelectGame={onSelectGame} gameHref={gameHref} onLight={onLight} onPoint={point} onLeave={() => setPointer(null)} />
          <MapFlights
            games={games}
            flights={flights}
            selectedId={selectedId}
            filter={filter}
            ids={ids}
            onSelectGame={onSelectGame}
            gameHref={gameHref}
            onLight={onLight}
            onPoint={point}
            onLeave={() => setPointer(null)}
          />
          <MapArenas
            games={games}
            selectedId={selectedId}
            filter={filter}
            onSelectGame={onSelectGame}
            gameHref={gameHref}
            onLight={onLight}
            onPoint={point}
            onLeave={() => setPointer(null)}
          />
        </g>
      </svg>
      <MapTips games={games} selectedFlight={flights.find((flight) => flight.gameId === selectedId)} pointer={pointer} view={zoom.view} />
      {/* On a phone the drawing leaves room under it, where the buttons sit; from md they sit over the ocean above Washington, which has no team. */}
      {zoomable ? <MapZoomControls view={zoom.view} onZoomIn={zoom.zoomIn} onZoomOut={zoom.zoomOut} onReset={zoom.reset} className="absolute right-3 bottom-3 z-10 md:top-3 md:right-auto md:bottom-auto md:left-3" /> : null}
    </div>
  );
}

export type MapIds = ReturnType<typeof useMapIds>;

/** Definition ids of this map alone, so two maps on a page never share a gradient. */
function useMapIds() {
  const base = `map${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return { grid: `${base}-grid`, spot: `${base}-spot`, glow: `${base}-glow`, depart: `${base}-depart` };
}
