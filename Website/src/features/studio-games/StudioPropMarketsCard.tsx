"use client";

import { GradeBadge } from "@/components/ui/Badge";
import type { PlayerGameLogEntry, PlayerProp, StatId } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { computeHitRate } from "@/lib/research/hitRate";
import { formatOdds } from "@/lib/research/odds";
import { STAT_FAMILIES, getStatValue } from "@/lib/research/stats";
import { orderProps } from "./studioPlayer";
import { studioChoice, studioChoiceOn, studioDisplay } from "./StudioParts";

/** Every posted prop, with its hit rate and both slip sides. */
export function StudioPropMarketsCard({
  league,
  playerId,
  playerName,
  matchup,
  props,
  log,
  stat,
  onSelect,
}: {
  league: string;
  playerId: string;
  playerName: string;
  matchup: string;
  props: readonly PlayerProp[];
  log: readonly PlayerGameLogEntry[];
  stat: StatId | null;
  onSelect: (stat: StatId) => void;
}) {
  const ordered = orderProps(props, log);
  if (ordered.length === 0) return <p className="text-sm text-warm-muted">No props posted.</p>;
  return (
    <section>
      <h3 className={cn(studioDisplay, "mb-3 text-[16px] leading-none font-bold text-white uppercase")}>All active prop markets</h3>
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720]">
        {ordered.map((prop) => {
          const values = log.map((game) => getStatValue(game, prop.stat));
          const rate = computeHitRate(values, prop.line);
          const recent = values.slice(-10);
          const selected = prop.stat === stat;
          const book = prop.over.price !== 0 ? prop.over.book : prop.under.price !== 0 ? prop.under.book : null;
          return (
            <div key={`${prop.stat}-${prop.line}`} className={cn("flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.02]", selected && "bg-white/[0.03]")}>
              <button type="button" aria-pressed={selected} onClick={() => onSelect(prop.stat)} className="min-w-0 flex-1 text-left">
                <span className="block text-[13px] font-semibold text-white">Over {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}</span>
                <span className="mt-1 block text-[11px] text-zinc-400 tabular-nums">
                  {book ? `${book}` : ""}
                  {book && rate.rate !== null ? " · " : ""}
                  {rate.rate !== null ? `${formatPercent(rate.rate)} (${rate.hits}/${rate.total})` : ""}
                </span>
                <span className="mt-1.5 flex gap-0.5">
                  {recent.map((value, index) => (
                    <span key={`${prop.stat}-${index}`} className={cn("h-3 w-1.5 rounded-[2px]", value > prop.line ? "bg-emerald-400" : value === prop.line ? "bg-white/20" : "bg-rose-400/70")} />
                  ))}
                </span>
              </button>
              <span className="flex shrink-0 items-center gap-1.5">
                <GradeBadge grade={prop.grade} />
                <SidePill league={league} playerId={playerId} playerName={playerName} prop={prop} side="over" matchup={matchup} hits={rate.hits} sample={rate.total} />
                <SidePill league={league} playerId={playerId} playerName={playerName} prop={prop} side="under" matchup={matchup} hits={rate.misses} sample={rate.total} />
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SidePill({
  league,
  playerId,
  playerName,
  prop,
  side,
  matchup,
  hits,
  sample,
}: {
  league: string;
  playerId: string;
  playerName: string;
  prop: PlayerProp;
  side: "over" | "under";
  matchup: string;
  hits: number;
  sample: number;
}) {
  const { legs, toggle } = useSlip();
  const price = prop[side].price;
  if (price === 0) return null;
  const leg = propLeg({ league, playerId, playerName, stat: prop.stat, line: prop.line, side, price, book: prop[side].book, matchup, hits, sample });
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(leg)}
      className={cn("w-[86px] rounded-lg px-2 py-1 text-[11px] font-semibold tabular-nums", saved ? studioChoiceOn : cn(studioChoice, "text-warm"))}
    >
      <span className={saved ? "font-semibold" : "font-semibold text-zinc-100"}>{side === "over" ? "Over" : "Under"}</span>
      <span className={saved ? "ml-1.5 text-xs" : "ml-1.5 text-xs text-zinc-400"}>{formatOdds(price)}</span>
    </button>
  );
}
