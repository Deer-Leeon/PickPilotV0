"use client";

import type { MouseEvent, PointerEvent } from "react";
import { teamLogoUrl } from "@/components/media/imageUrls";
import type { Game } from "@/data/types";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { stateShapes } from "@/lib/map/projection";
import { collegeStatePaints, isCollegeNight } from "@/lib/map/collegeMap";
import { stateFillOpacity, statePaints } from "@/lib/map/stateMark";
import { byMouse } from "./byMouse";
import { chooseFromKey } from "./chooseGame";
import { MapLink } from "./MapLink";

interface MapDepartureProps {
  games: readonly Game[];
  selectedId: string | null;
  clipId: string;
  onSelectGame: (gameId: string) => void;
  /** Address that chooses this game. The night's first game leaves `game` out. */
  gameHref: (gameId: string) => string;
  onLight: (gameId: string | null) => void;
  onPoint: (event: MouseEvent<SVGElement>, target: { gameId: string }) => void;
  onLeave: () => void;
}

/**
 * Every club playing tonight, on the state it plays in. Two clubs in one
 * state split it with a slanted line, and each logo sits on its own side.
 * The state border may trim the crest. Clicking the logo or its part of the
 * state chooses that club's game. Toronto has no state on this map.
 */
export function MapDeparture({ games, selectedId, clipId, onSelectGame, gameHref, onLight, onPoint, onLeave }: MapDepartureProps) {
  const paints = isCollegeNight(games) ? collegeStatePaints(games, selectedId) : statePaints(games);
  if (paints.length === 0) return null;
  return (
    <g>
      {paints.map((paint) => {
        const shape = stateShapes.find((entry) => entry.code === paint.code);
        if (!shape) return null;
        const stateId = `${clipId}-${paint.code}`;
        return (
          <g key={paint.code}>
            <clipPath id={stateId}>
              <path d={shape.d} />
            </clipPath>
            {paint.bands.map((band) =>
              band.clip ? (
                <clipPath id={`${stateId}-${band.abbr}`} key={`${band.abbr}-clip`}>
                  <polygon points={band.clip} />
                </clipPath>
              ) : null,
            )}
            <g clipPath={`url(#${stateId})`}>
              {paint.bands.map((band) => {
                const game = games.find(
                  (entry) =>
                    entry.away.team.abbr === band.abbr ||
                    entry.home.team.abbr === band.abbr ||
                    entry.away.team.id === band.abbr ||
                    entry.home.team.id === band.abbr,
                );
                const logo = teamLogoUrl(band.logoKey);
                const choose = () => game && onSelectGame(game.id);
                const label = game ? `${game.away.team.abbr} at ${game.home.team.abbr}` : band.abbr;
                const clip = band.clip ? `url(#${stateId}-${band.abbr})` : undefined;
                const mark = (
                  <>
                    <path d={shape.d} fill={band.color} fillOpacity={stateFillOpacity(band.color)} />
                    {logo ? (
                      <image href={logo} x={band.logo.x} y={band.logo.y} width={band.logo.size} height={band.logo.size} preserveAspectRatio="xMidYMid meet" />
                    ) : null}
                  </>
                );
                const pointAt = {
                  onPointerEnter: (event: PointerEvent<SVGElement>) => game && byMouse(event) && onLight(game.id),
                  onPointerMove: (event: PointerEvent<SVGElement>) => game && byMouse(event) && onPoint(event, { gameId: game.id }),
                  onPointerLeave: (event: PointerEvent<SVGElement>) => {
                    if (!byMouse(event)) return;
                    onLight(null);
                    onLeave();
                  },
                };
                if (!game) {
                  return (
                    <g key={band.abbr} aria-label={label} className="cursor-pointer outline-none" clipPath={clip} {...pointAt}>
                      {mark}
                    </g>
                  );
                }
                return (
                  <MapLink
                    key={band.abbr}
                    href={gameHref(game.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    className="cursor-pointer outline-none"
                    clipPath={clip}
                    onClick={(event) => openPlayerClick(event, choose)}
                    onKeyDown={(event) => chooseFromKey(event, choose)}
                    {...pointAt}
                  >
                    {mark}
                  </MapLink>
                );
              })}
              {paint.dividers.map((line) => (
                <line
                  key={`${line.x1}-${line.y1}`}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke="var(--color-fg)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              ))}
            </g>
            <path d={shape.d} fill="none" stroke="var(--color-map-line)" strokeWidth="1" pointerEvents="none" />
          </g>
        );
      })}
    </g>
  );
}
