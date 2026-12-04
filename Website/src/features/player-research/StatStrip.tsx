import { SideScroller } from "@/components/ui/SideScroller";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/cn";
import { formatAverage, formatSigned } from "@/lib/format";
import { explain, explainStat, type Definition } from "@/lib/glossary";
import { FAVORABLE_HIT_RATE, formatHitRate, formatSample, type HitRate } from "@/lib/research/hitRate";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { StripStat } from "@/lib/research/view";

interface StatStripProps {
  hitRate: HitRate;
  stats: readonly StripStat[];
}

const STRIP_TERMS: Record<StripStat["key"], Definition> = {
  pts: explainStat("PTS"),
  ast: explainStat("AST"),
  reb: explainStat("REB"),
  threes: explainStat("3PM"),
  min: explain("MIN"),
  usg: explain("USG"),
  fga: explain("FGA"),
};

/**
 * Hit rate on the selected prop, then the player's averages over the games on
 * screen. The small figure beside an average is its difference from the full
 * season, and only shows when a sample window or filter is narrowing the games.
 * Figures that do not fit scroll sideways and fade at the pill's edge.
 */
export function StatStrip({ hitRate, stats }: StatStripProps) {
  const rateClass = hitRate.rate === null ? "text-fg-muted" : hitRate.rate >= FAVORABLE_HIT_RATE ? "text-good-fg" : "text-bad-fg";

  return (
    <div className="flex w-full rounded-xl bg-raised sm:inline-flex sm:w-auto sm:max-w-full">
      <SideScroller className="min-w-0 px-4 py-2">
        <dl className="flex w-max items-center gap-4 font-mono sm:gap-5">
          {/* Extra room instead of a divider between the hit rate and the averages. */}
          <div className="shrink-0 pr-2 sm:pr-3" {...flashKey(standOutTargets.hitRate)}>
            <dt className="font-sans text-caption text-fg-subtle">
              <Term {...explain("HIT_RATE")} />
            </dt>
            <dd className={cn("whitespace-nowrap text-label font-bold", rateClass)}>
              {formatHitRate(hitRate)} ({formatSample(hitRate)})
            </dd>
          </div>
          {stats.map((stat) => (
            <div key={stat.key} className="shrink-0">
              <dt className="text-caption text-fg-subtle">
                <Term {...STRIP_TERMS[stat.key]}>{stat.label}</Term>
              </dt>
              <dd className="whitespace-nowrap text-label font-bold text-fg">
                {stat.value === null ? "—" : `${formatAverage(stat.value)}${stat.suffix}`}
                {stat.delta !== null ? (
                  <span
                    title="Compared with the full-season average"
                    className={cn("ml-1 text-caption", stat.delta > 0.04 ? "text-good-fg" : stat.delta < -0.04 ? "text-bad-fg" : "text-fg-subtle")}
                  >
                    {formatSigned(stat.delta)}
                    {stat.suffix}
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </SideScroller>
    </div>
  );
}
