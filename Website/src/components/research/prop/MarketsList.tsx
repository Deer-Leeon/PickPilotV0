"use client";

import { GradeBadge } from "@/components/ui/Badge";
import { touchClass, usePhoneLook } from "@/components/ui/phoneLook";
import { Term } from "@/components/ui/Term";
import type { PlayerGameLogEntry, PlayerProp, StatId } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { explainGrade, explainStat } from "@/lib/glossary";
import { computeHitRate } from "@/lib/research/hitRate";
import { hitCount, pickLabel, worded } from "@/lib/research/propWording";
import { statValues } from "@/lib/research/stats";
import { FormTicks } from "@/components/research/FormTicks";
import { PropSides, type PriceLook } from "./PropSides";

const RECENT = 10;

/** Every posted market, best first, with its hit rate, recent form and both slip sides. Choosing a row charts it. */
export function MarketsList({
  look,
  league,
  playerId,
  playerName,
  matchup,
  props,
  log,
  stat,
  onSelect,
}: {
  look: PriceLook;
  league: string;
  playerId: string;
  playerName: string;
  matchup: string;
  /** Already in the page's order (`orderProps`). */
  props: readonly PlayerProp[];
  log: readonly PlayerGameLogEntry[];
  stat: StatId;
  onSelect: (stat: StatId) => void;
}) {
  const phoneLook = usePhoneLook();
  if (props.length === 0) return <p className="py-6 text-center text-body text-fg-muted">No props posted for this player yet.</p>;
  return (
    <ul className="space-y-1">
      {props.map((prop) => {
        const values = statValues(log, prop.stat);
        const rate = computeHitRate(values, prop.line);
        const recent = values.slice(-RECENT);
        const selected = prop.stat === stat;
        return (
          <li key={`${prop.stat}-${prop.line}`} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-3 py-2.5 transition-colors", selected ? "bg-raised" : "hover:bg-tint")}>
            <button type="button" aria-pressed={selected} onClick={() => onSelect(prop.stat)} className="min-w-36 flex-1 text-left">
              <span className={cn("block text-body font-semibold", selected ? "text-accent-fg" : "text-fg")}>
                {pickLabel(worded(prop))}
                <span className="sr-only">, {explainStat(prop.stat).definition}</span>
              </span>
              <span className="mt-0.5 block text-label text-fg-muted tabular-nums">
                {rate.rate !== null ? `${hitCount(worded(prop), rate.hits, rate.total)} · ${formatPercent(rate.rate)}` : "No matching games"}
              </span>
              <span className="mt-1.5 flex">
                <FormTicks results={recent.map((value) => (value > prop.line ? "over" : value === prop.line ? "push" : "under"))} />
              </span>
            </button>
            <span className={cn("flex shrink-0 items-center gap-1.5", touchClass(phoneLook, "max-sm:gap-3"))}>
              {/* Above the prices, so the grade's tap area wins where the two meet. */}
              {prop.grade ? (
                <Term {...explainGrade(prop.grade)} className={touchClass(phoneLook, "max-sm:z-10")}>
                  <GradeBadge grade={prop.grade} />
                </Term>
              ) : null}
              <PropSides league={league} playerId={playerId} playerName={playerName} matchup={matchup} prop={prop} log={log} look={look} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
