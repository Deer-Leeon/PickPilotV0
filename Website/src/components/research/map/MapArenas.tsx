"use client";

import type { MouseEvent } from "react";
import type { Game } from "@/data/types";
import { arenaNodes, labelNudge } from "@/lib/map/projection";
import { matchesSlateFilter, type SlateFilter } from "@/lib/research/broadcast/slateFilter";
import { byMouse } from "./byMouse";

interface MapArenasProps {
  games: readonly Game[];
  /** Null when no game is chosen. */
  selectedId: string | null;
  filter: SlateFilter;
  onSelectGame: (gameId: string) => void;
  /** Pointer over an arena playing tonight, or null when it leaves. */
  onLight: (gameId: string | null) => void;
  /** Pointer over an arena: its game, or the team when it is off tonight. */
  onPoint: (event: MouseEvent<SVGGElement>, target: { gameId: string } | { abbr: string }) => void;
  onLeave: () => void;
}

/** Every arena: a dot, the teams playing tonight labelled, and a ring on each home floor. */
export function MapArenas({ games, selectedId, filter, onSelectGame, onLight, onPoint, onLeave }: MapArenasProps) {
  return arenaNodes(games).map((node) => {
    const gameId = node.gameId;
    const game = gameId ? games.find((entry) => entry.id === gameId) : undefined;
    const dim = game !== undefined && gameId !== selectedId && !matchesSlateFilter(game, filter);
    const nudge = labelNudge(node.abbr);
    return (
      <g
        key={node.abbr}
        opacity={node.active ? (dim ? 0.3 : 1) : 0.25}
        className={node.active ? "cursor-pointer" : undefined}
        onPointerMove={(event) => byMouse(event) && onPoint(event, node.active && gameId ? { gameId } : { abbr: node.abbr })}
        onPointerEnter={(event) => byMouse(event) && onLight(node.active ? gameId : null)}
        onPointerLeave={(event) => {
          if (!byMouse(event)) return;
          onLight(null);
          onLeave();
        }}
        onClick={node.active && gameId ? () => onSelectGame(gameId) : undefined}
      >
        {/* A tap on a city lands on the city, not only on its small dot. */}
        {node.active ? <circle cx={node.x} cy={node.y} r="11" fill="transparent" /> : null}
        {node.active && node.home ? (
          <>
            <circle cx={node.x} cy={node.y} r="15" fill="none" stroke={node.color} strokeOpacity="0.35" />
            <circle cx={node.x} cy={node.y} r="9" fill="none" stroke={node.color} strokeOpacity="0.8" />
          </>
        ) : null}
        <circle cx={node.x} cy={node.y} r={node.active ? 3.2 : 1.8} className={node.active ? "fill-fg" : "fill-fg-muted"} />
        {node.active ? (
          <text
            x={node.x + nudge.dx}
            y={node.y + nudge.dy}
            textAnchor={nudge.anchor}
            className="fill-fg"
            fontSize="12"
            stroke="var(--color-stage)"
            strokeWidth="4"
            paintOrder="stroke"
          >
            {node.abbr}
          </text>
        ) : null}
      </g>
    );
  });
}
