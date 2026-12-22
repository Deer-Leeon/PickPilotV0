import type { BenchDepth } from "@/data/types";

/** How faint the bench is beside the starters, in the bars and the ring. */
export const BENCH_OPACITY = 0.35;

const ROWS = [
  { key: "min", label: "Minutes" },
  { key: "pts", label: "Points" },
] as const;

/**
 * Starters against the bench per game, one split bar for minutes and one for points,
 * each with the starters' figure on the left and the bench's on the right.
 */
export function BenchBars({ depth, color }: { depth: BenchDepth; color: string }) {
  return (
    <dl className="mt-4 space-y-3">
      {ROWS.map(({ key, label }) => {
        const starters = depth.starters[key];
        const bench = depth.bench[key];
        const whole = starters + bench;
        const split = whole > 0 ? (starters / whole) * 100 : 0;
        return (
          <div key={key} data-bench-bar={key}>
            <dt className="text-caption font-medium text-fg-subtle">{label} per game</dt>
            <dd className="mt-1">
              <div className="flex items-baseline justify-between gap-3 text-label tabular-nums">
                <span className="text-fg">
                  <span className="text-fg-muted">Starters </span>
                  {starters.toFixed(1)}
                </span>
                <span className="text-fg">
                  <span className="text-fg-muted">Bench </span>
                  {bench.toFixed(1)}
                </span>
              </div>
              <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="mt-1 block h-2 w-full" aria-hidden="true">
                <rect x={0} y={0} width={split} height={6} rx={1} fill={color} />
                <rect x={Math.min(100, split + 1)} y={0} width={Math.max(0, 99 - split)} height={6} rx={1} fill={color} fillOpacity={BENCH_OPACITY} />
              </svg>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
