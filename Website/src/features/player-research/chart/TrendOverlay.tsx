import { cn } from "@/lib/cn";
import type { ChartModel } from "@/lib/research/view";

/** Horizontal centre of a column, in percent of the track. */
const columnCentre = (index: number, columns: number) => ((index + 0.5) / columns) * 100;

/**
 * The trend line over the bars: one point per game plus tonight, plotted on
 * the right-hand axis. It shares the bars' box, so heights line up exactly.
 */
export function TrendOverlay({ trend, columns }: { trend: NonNullable<ChartModel["trend"]>; columns: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <polyline
          points={trend.points.map((point, index) => `${columnCentre(index, columns).toFixed(2)},${((1 - point.fraction) * 100).toFixed(2)}`).join(" ")}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {trend.points.map((point, index) => (
        <div
          key={index}
          className="absolute flex -translate-x-1/2 translate-y-1/2 flex-col items-center"
          style={{ left: `${columnCentre(index, columns)}%`, bottom: `${point.fraction * 100}%` }}
        >
          {/* No outline on the label: its fill and shadow lift it off the bars. The dot below carries green or red. */}
          <span
            className={cn(
              "absolute bottom-full mb-1 whitespace-nowrap rounded bg-active px-1.5 py-0.5 font-mono text-caption font-bold leading-tight shadow",
              point.isUpcoming ? "text-good-fg" : "text-fg",
            )}
          >
            {point.text}
          </span>
          <span className={cn("rounded-full border-[2.5px] bg-card", point.favorable ? "border-good" : "border-bad", point.isUpcoming ? "size-3" : "size-2.5")} />
        </div>
      ))}
    </div>
  );
}
