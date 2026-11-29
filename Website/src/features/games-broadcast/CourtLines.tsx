"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { OddsPill } from "@/components/ui/OddsPill";
import type { Game, GameLineOffer, GameLines } from "@/data/types";
import { offerLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { FAVORABLE_HIT_RATE } from "@/lib/research/hitRate";

interface CourtLinesProps {
  league: string;
  game: Game;
  lines: GameLines | null;
}

const STRONG_TREND = 0.7;

/** Spread, total, derivatives and moneyline, in the court's place. */
export function CourtLines({ league, game, lines }: CourtLinesProps) {
  if (!lines) {
    return (
      <section className="flex h-full min-h-64 items-center justify-center rounded-xl border border-white/10 bg-[#11141B]/85">
        <EmptyState title="No lines posted" description="The board appears once a price is up for this game." />
      </section>
    );
  }

  const strong = lines.derivatives.some((offer) => (hitRate(offer) ?? 0) >= STRONG_TREND);
  const groups: { title: string; note: string | null; offers: GameLineOffer[] }[] = [
    { title: "Point spread", note: "Best price", offers: lines.spread },
    { title: "Game total", note: lines.consensusTotal > 0 ? `${lines.consensusTotal} consensus` : null, offers: lines.total },
    { title: "1st half and quarter", note: strong ? "Strong trend" : null, offers: lines.derivatives },
    { title: "Moneyline", note: "Best price", offers: lines.moneyline },
  ];

  return (
    <section className="@container flex h-full min-h-64 flex-col overflow-y-auto rounded-xl border border-white/10 bg-[#11141B]/85 p-3">
      <div className="grid grid-cols-1 gap-3 @min-[36rem]:grid-cols-2">
        {groups.map((group) => (
          <div key={group.title} className="rounded-lg bg-white/[0.03] px-3 py-2.5">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h3 className="font-mono text-[10px] tracking-[0.16em] text-warm-muted uppercase">{group.title}</h3>
              {group.note ? <span className={cn("font-mono text-[10px]", group.note === "Strong trend" ? "text-good-fg" : "text-warm-muted")}>{group.note}</span> : null}
            </div>
            <ul className="space-y-1.5">
              {group.offers.map((offer) => (
                <OfferRow key={offer.id} league={league} game={game} offer={offer} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function OfferRow({ league, game, offer }: { league: string; game: Game; offer: GameLineOffer }) {
  const { legs, toggle } = useSlip();
  const leg = offerLeg(league, game, offer);
  const saved = legs.some((item) => item.id === leg.id);
  const rate = hitRate(offer);
  const favorable = rate !== null && rate >= FAVORABLE_HIT_RATE;
  return (
    <li className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5", saved ? "bg-amber-500/15" : "bg-black/20")}>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-white">{offer.title}</div>
        <div className={cn("font-mono text-[10px]", rate === null ? "text-warm-muted" : favorable ? "text-good-fg" : "text-bad-fg")}>
          {offer.trend.wins}-{offer.trend.losses} {offer.trend.label}
          {rate !== null ? ` (${formatPercent(rate)} hit rate)` : ""}
        </div>
      </div>
      {offer.price !== 0 ? <OddsPill price={offer.price} book={offer.book} highlight={offer.isBest} className="text-xs" /> : null}
      <button
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${offer.slipTitle}` : `Save ${offer.slipTitle}`}
        onClick={() => toggle(leg)}
        className={cn(
          "shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] transition",
          saved ? "bg-amber-500/20 text-amber-100" : "bg-white/5 text-warm hover:bg-white/10",
        )}
      >
        {saved ? "✓" : "+"}
      </button>
    </li>
  );
}

function hitRate(offer: GameLineOffer): number | null {
  const games = offer.trend.wins + offer.trend.losses;
  return games > 0 ? offer.trend.wins / games : null;
}
