import type { Game } from "@/data/types";
import { flightTip, flightTravel } from "@/lib/map/flightTip";
import { MAP_VIEW, type FlightArc } from "@/lib/map/projection";
import { WHOLE_MAP, zoomedPoint, type MapZoom } from "@/lib/map/zoom";

export type MapPointer = { x: number; y: number } & ({ gameId: string } | { abbr: string });

/** The labels over the full map: the chosen flight's miles and zones at its top, and the tip under the pointer. */
export function MapTips({
  games,
  selectedFlight,
  pointer,
  view = WHOLE_MAP,
}: {
  games: readonly Game[];
  selectedFlight: FlightArc | undefined;
  pointer: MapPointer | null;
  view?: MapZoom;
}) {
  const selected = selectedFlight ? games.find((game) => game.id === selectedFlight.gameId) : undefined;
  const travel = selected ? flightTravel(selected) : null;
  const hovered = pointer && "gameId" in pointer ? games.find((game) => game.id === pointer.gameId) : undefined;
  const tip = hovered && hovered.id !== selected?.id ? flightTip(hovered) : null;
  const apex = selectedFlight ? zoomedPoint(view, selectedFlight.apex) : null;

  return (
    <>
      {apex && travel ? (
        <div
          className="pointer-events-none absolute z-10 hidden -translate-x-1/2 -translate-y-[calc(100%+18px)] text-center sm:block"
          style={{
            left: `${(apex.x / MAP_VIEW.width) * 100}%`,
            top: `${(apex.y / MAP_VIEW.height) * 100}%`,
          }}
        >
          <p className="font-mono text-label text-fg [text-shadow:0_1px_2px_var(--color-stage),0_0_12px_var(--color-stage)]">{travel.miles}</p>
          <span className="mx-auto mt-1.5 block h-px w-8 bg-accent/80" />
          <p className="mt-1.5 text-caption text-fg-muted [text-shadow:0_1px_2px_var(--color-stage),0_0_10px_var(--color-stage)]">{travel.shift}</p>
        </div>
      ) : null}
      {pointer && "abbr" in pointer ? (
        <div className="pointer-events-none absolute z-20 rounded-lg bg-card/95 px-2.5 py-1.5 shadow-xl" style={{ left: pointer.x, top: pointer.y }}>
          <p className="text-label text-fg">{pointer.abbr} · Off tonight</p>
        </div>
      ) : null}
      {tip && pointer ? (
        <div className="pointer-events-none absolute z-20 max-w-56 rounded-lg bg-card/95 px-2.5 py-1.5 shadow-xl" style={{ left: pointer.x, top: pointer.y }}>
          <p className="text-label text-fg">{tip.title}</p>
          <p className="text-caption text-fg-muted">{tip.detail}</p>
        </div>
      ) : null}
    </>
  );
}
