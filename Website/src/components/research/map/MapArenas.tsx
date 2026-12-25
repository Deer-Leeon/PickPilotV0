"use client";

import type { MouseEvent, PointerEvent } from "react";
import type { Game } from "@/data/types";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { collegeArenaNodes, collegeStatePaints, isCollegeNight } from "@/lib/map/collegeMap";
import { arenaNodes, labelNudge } from "@/lib/map/projection";
import { statePaints } from "@/lib/map/stateMark";
import { matchesSlateFilter, type SlateFilter } from "@/lib/research/broadcast/slateFilter";
import { byMouse } from "./byMouse";
import { chooseFromKey } from "./chooseGame";
import { MapLink } from "./MapLink";

interface MapArenasProps {
  games: readonly Game[];
  /** Null when no game is chosen. */
  selectedId: string | null;
  filter: SlateFilter;
  onSelectGame: (gameId: string) => void;
  /** Address that chooses this game. The night's first game leaves `game` out. */
  gameHref: (gameId: string) => string;
  /** Pointer over an arena playing tonight, or null when it leaves. */
  onLight: (gameId: string | null) => void;
  /** Pointer over an arena: its game, or the team when it is off tonight. */
  onPoint: (event: MouseEvent<SVGElement>, target: { gameId: string } | { abbr: string }) => void;
  onLeave: () => void;
}

/** Every arena: a dot, a ring on each home floor, and a label only when the state has no logo. */
export function MapArenas({ games, selectedId, filter, onSelectGame, gameHref, onLight, onPoint, onLeave }: MapArenasProps) {
  const college = isCollegeNight(games);
  const paints = college ? collegeStatePaints(games, selectedId) : statePaints(games);
  const marked = new Set(paints.flatMap((paint) => paint.bands.map((band) => band.abbr)));
  return (college ? collegeArenaNodes(games) : arenaNodes(games)).map((node) => {
    const gameId = node.gameId;
    const game = gameId ? games.find((entry) => entry.id === gameId) : undefined;
    const dim = game !== undefined && gameId !== selectedId && !matchesSlateFilter(game, filter);
    const nudge = labelNudge(node.abbr);
    const chosenCollege = college && selectedId !== null && gameId === selectedId;
    const showLabel = node.active && !marked.has(node.id) && !marked.has(node.abbr) && (!college || chosenCollege);
    const playing = node.active && gameId ? gameId : null;
    const mark = (
      <>
        {/* A tap on a city lands on the city, not only on its small dot. */}
        {node.active ? <circle cx={node.x} cy={node.y} r="11" fill="transparent" /> : null}
        {node.active && node.home ? (
          <>
            <circle cx={node.x} cy={node.y} r="15" fill="none" stroke={node.color} strokeOpacity="0.35" />
            <circle cx={node.x} cy={node.y} r="9" fill="none" stroke={node.color} strokeOpacity="0.8" />
          </>
        ) : null}
        <circle cx={node.x} cy={node.y} r={node.active ? 3.2 : 1.8} className={node.active ? "fill-fg" : "fill-fg-muted"} />
        {showLabel ? (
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
      </>
    );
    const pointAt = {
      onPointerMove: (event: PointerEvent<SVGElement>) => byMouse(event) && onPoint(event, playing ? { gameId: playing } : { abbr: node.abbr }),
      onPointerEnter: (event: PointerEvent<SVGElement>) => byMouse(event) && onLight(playing),
      onPointerLeave: (event: PointerEvent<SVGElement>) => {
        if (!byMouse(event)) return;
        onLight(null);
        onLeave();
      },
    };
    if (!playing) {
      return (
        <g key={node.id} opacity={node.active ? 1 : 0.25} className={node.active ? "cursor-pointer" : undefined} {...pointAt}>
          {mark}
        </g>
      );
    }
    const choose = () => onSelectGame(playing);
    return (
      <MapLink
        key={node.id}
        href={gameHref(playing)}
        aria-label={game ? `${game.away.team.abbr} at ${game.home.team.abbr}` : node.abbr}
        opacity={dim ? 0.3 : 1}
        className="cursor-pointer outline-none"
        onClick={(event) => openPlayerClick(event, choose)}
        onKeyDown={(event) => chooseFromKey(event, choose)}
        {...pointAt}
      >
        {mark}
      </MapLink>
    );
  });
}
