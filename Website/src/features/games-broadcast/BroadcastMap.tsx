"use client";

import { useState, type MouseEvent } from "react";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { flightTip, flightTravel } from "./flightTip";
import { arenaNodes, flightArcs, labelNudge, MAP_VIEW, stateOutlines } from "./map";
import { matchesSlateFilter, type SlateFilter } from "./slateFilter";

interface BroadcastMapProps {
  games: readonly Game[];
  selectedId: string;
  onSelectGame: (gameId: string) => void;
  /** Games outside this filter stay on the map, drawn quieter. */
  filter?: SlateFilter;
}

/** State outlines, every arena, and one curved flight from each visitor to the home floor. */
export function BroadcastMap({ games, selectedId, onSelectGame, filter = "all" }: BroadcastMapProps) {
  const flights = [...flightArcs(games)].sort((a, b) => Number(a.gameId === selectedId) - Number(b.gameId === selectedId));
  const nodes = arenaNodes(games);
  const [hover, setHover] = useState<{ x: number; y: number; gameId: string } | null>(null);
  const [offTonight, setOffTonight] = useState<{ x: number; y: number; abbr: string } | null>(null);
  const hovered = hover ? games.find((game) => game.id === hover.gameId) : null;
  const tip = hovered ? flightTip(hovered) : null;
  const selected = games.find((game) => game.id === selectedId);
  const travel = selected ? flightTravel(selected) : null;
  const selectedFlight = flights.find((flight) => flight.gameId === selectedId);

  const showTip = (event: MouseEvent<SVGGElement>, gameId: string) => {
    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!bounds) return;
    setOffTonight(null);
    setHover({ x: event.clientX - bounds.left + 14, y: event.clientY - bounds.top + 14, gameId });
  };

  const showOff = (event: MouseEvent<SVGGElement>, abbr: string) => {
    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!bounds) return;
    setHover(null);
    setOffTonight({ x: event.clientX - bounds.left + 14, y: event.clientY - bounds.top + 14, abbr });
  };

  return (
    <div className="relative min-h-72 flex-1">
    <svg viewBox={`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`} className="h-full min-h-72 w-full" role="img" aria-label="Tonight's games on a map of the United States">
      <defs>
        <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.025)" strokeWidth="1" />
        </pattern>
        <radialGradient id="map-spot" cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="70%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        <linearGradient id="flight-gold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <filter id="flight-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width={MAP_VIEW.width} height={MAP_VIEW.height} fill="#0B0D10" />
      <rect width={MAP_VIEW.width} height={MAP_VIEW.height} fill="url(#map-spot)" />
      <rect width={MAP_VIEW.width} height={MAP_VIEW.height} fill="url(#map-grid)" />
      {stateOutlines.map((outline) => (
        <path key={outline.slice(0, 24)} d={outline} fill="#12161F" stroke="#1F2633" strokeWidth="1" />
      ))}
      {flights.map((flight) => {
        const selected = flight.gameId === selectedId;
        const game = games.find((entry) => entry.id === flight.gameId);
        const dim = Boolean(game) && !selected && game !== undefined && !matchesSlateFilter(game, filter);
        return (
          <g
            key={flight.gameId}
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            aria-label={`${flight.awayAbbr} at ${flight.homeAbbr}`}
            className={cn(
              "cursor-pointer outline-none",
              selected ? "text-accent" : "text-warm-muted",
              selected ? undefined : dim ? "opacity-20 hover:opacity-60" : "opacity-45 hover:opacity-100",
            )}
            style={{ outline: "none" }}
            onMouseMove={(event) => {
              if (selected) {
                setHover(null);
                return;
              }
              showTip(event, flight.gameId);
            }}
            onMouseLeave={() => setHover(null)}
            onClick={(event) => {
              event.currentTarget.blur();
              onSelectGame(flight.gameId);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.currentTarget.blur();
                onSelectGame(flight.gameId);
              }
            }}
          >
            <path d={flight.path} stroke="transparent" strokeWidth="14" fill="none" />
            <path
              d={flight.path}
              fill="none"
              stroke={selected ? "url(#flight-gold)" : "currentColor"}
              strokeWidth={selected ? 2.5 : 1.5}
              strokeLinecap="butt"
              filter={selected ? "url(#flight-glow)" : undefined}
              strokeDasharray={selected ? "5 4" : undefined}
              className={selected ? "animate-flight" : undefined}
            />
            <path
              d="M -6 -2.2 L 0 0 L -6 2.2 Z"
              transform={`translate(${flight.arrow.x} ${flight.arrow.y}) rotate(${flight.arrow.degrees})`}
              fill={selected ? "#FBBF24" : "currentColor"}
            />
          </g>
        );
      })}
      {nodes.map((node) => {
        const gameId = node.gameId;
        const game = gameId ? games.find((entry) => entry.id === gameId) : undefined;
        const dim = Boolean(game) && gameId !== selectedId && game !== undefined && !matchesSlateFilter(game, filter);
        const nudge = labelNudge(node.abbr);
        return (
        <g
          key={node.abbr}
          opacity={node.active ? (dim ? 0.3 : 1) : 0.25}
          className={node.active ? "cursor-pointer" : undefined}
          onMouseMove={
            node.active && gameId
              ? (event) => showTip(event, gameId)
              : (event) => showOff(event, node.abbr)
          }
          onMouseLeave={() => {
            setHover(null);
            setOffTonight(null);
          }}
          onClick={node.active && gameId ? () => onSelectGame(gameId) : undefined}
        >
          {node.active && node.home ? (
            <>
              <circle cx={node.x} cy={node.y} r="15" fill="none" stroke={node.color} strokeOpacity="0.35" />
              <circle cx={node.x} cy={node.y} r="9" fill="none" stroke={node.color} strokeOpacity="0.8" />
            </>
          ) : null}
          <circle cx={node.x} cy={node.y} r={node.active ? 3.2 : 1.8} className={node.active ? "fill-warm" : "fill-warm-muted"} />
          {node.active ? (
            <text
              x={node.x + nudge.dx}
              y={node.y + nudge.dy}
              textAnchor={nudge.anchor}
              className="fill-warm font-mono"
              fontSize="12"
              stroke="#0B0D10"
              strokeWidth="4"
              paintOrder="stroke"
            >
              {node.abbr}
            </text>
          ) : null}
        </g>
        );
      })}
    </svg>
    {selectedFlight && travel ? (
      <div
        className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+18px)] text-center"
        style={{
          left: `${(selectedFlight.apex.x / MAP_VIEW.width) * 100}%`,
          top: `${(selectedFlight.apex.y / MAP_VIEW.height) * 100}%`,
        }}
      >
        <p className="font-mono text-[12px] tracking-[0.22em] text-warm [text-shadow:0_1px_2px_var(--color-charcoal),0_0_12px_var(--color-charcoal)]">
          {travel.miles}
        </p>
        <span className="mx-auto mt-1.5 block h-px w-8 bg-accent/80" />
        <p className="mt-1.5 font-mono text-[9px] tracking-[0.28em] text-warm-muted uppercase [text-shadow:0_1px_2px_var(--color-charcoal),0_0_10px_var(--color-charcoal)]">
          {travel.shift}
        </p>
      </div>
    ) : null}
    {offTonight ? (
      <div
        className="pointer-events-none absolute z-20 rounded-lg border border-white/10 bg-card/95 px-2.5 py-1.5 shadow-xl"
        style={{ left: offTonight.x, top: offTonight.y }}
      >
        <p className="font-mono text-[11px] text-warm">{offTonight.abbr} · Off tonight</p>
      </div>
    ) : null}
    {tip && hover ? (
      <div
        className="pointer-events-none absolute z-20 max-w-56 rounded-lg border border-white/10 bg-card/95 px-2.5 py-1.5 shadow-xl"
        style={{ left: hover.x, top: hover.y }}
      >
        <p className="font-mono text-[11px] text-warm">{tip.title}</p>
        <p className="font-mono text-[10px] text-warm-muted">{tip.detail}</p>
      </div>
    ) : null}
    </div>
  );
}
