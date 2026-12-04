import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { miniFlight } from "@/lib/map/miniFlight";

/** The drawing's width in pixels at its usual size, so the dots and arrow keep their size on a long trip or a short hop. */
const DRAWN_WIDTH = 56;

/** One game's flight, small, cropped to the trip. The travel text beside it says the same, so it is hidden from screen readers. */
export function MiniFlight({ game, className }: { game: Game; className?: string }) {
  const flight = miniFlight(game);
  if (!flight) return null;
  const [x, y, width, height] = flight.viewBox.split(" ").map(Number) as [number, number, number, number];
  const unit = width / DRAWN_WIDTH;
  return (
    <svg viewBox={flight.viewBox} className={cn("h-8 w-14 shrink-0 rounded-md", className)} aria-hidden="true">
      <rect x={x} y={y} width={width} height={height} className="fill-stage" />
      <path d={flight.path} fill="none" className="stroke-accent" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <path
        d="M -4 -1.6 L 0 0 L -4 1.6 Z"
        transform={`translate(${flight.arrow.x} ${flight.arrow.y}) rotate(${flight.arrow.degrees}) scale(${unit})`}
        className="fill-accent"
      />
      <circle cx={flight.from.x} cy={flight.from.y} r={2 * unit} className="fill-fg-muted" />
      <circle cx={flight.to.x} cy={flight.to.y} r={2 * unit} className="fill-fg" />
    </svg>
  );
}
