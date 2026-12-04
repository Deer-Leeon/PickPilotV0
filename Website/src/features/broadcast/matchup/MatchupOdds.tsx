"use client";

import type { ReactNode } from "react";
import { BookBadge } from "@/components/media/BookBadge";
import { useSportsbook } from "@/components/media/sportsbooks";
import { PriceButton } from "@/components/research/PriceButton";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, GameLineOffer, GameLines } from "@/data/types";
import { offerLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { FAVORABLE_HIT_RATE } from "@/lib/research/hitRate";
import { formatOdds } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { GameLinesLabels, GameLinesTable } from "../shared/GameLinesTable";

interface MatchupOddsProps {
  league: string;
  game: Game;
  lines: GameLines | null;
}

/**
 * The game's prices: spread, moneyline and total laid out as on the Games
 * board, how each of those lines has gone, and the half and quarter lines.
 */
export function MatchupOdds({ league, game, lines }: MatchupOddsProps) {
  const records = lines ? [...lines.spread, ...lines.moneyline, ...lines.total] : [];
  return (
    <div className="flex flex-col gap-4 p-3 sm:px-4">
      <section aria-label="Game lines" className="space-y-2">
        <div className="px-4">
          <GameLinesLabels />
        </div>
        <div className="rounded-xl bg-card px-4 py-3">
          <GameLinesTable league={league} game={game} />
        </div>
      </section>
      {!lines ? (
        <EmptyState title="No line history posted" description="Records and the half and quarter lines appear once the books post them." />
      ) : (
        <div className="grid grid-cols-1 gap-3 @3xl:grid-cols-2">
          {records.length > 0 ? (
            <OfferGroup title="How these lines have gone">
              {records.map((offer) => (
                <li key={offer.id} className="flex items-center justify-between gap-3 rounded-lg bg-inset px-3 py-2">
                  <span className="min-w-0 text-body text-fg">{offer.title}</span>
                  <TrendRecord offer={offer} />
                </li>
              ))}
            </OfferGroup>
          ) : null}
          {lines.derivatives.length > 0 ? (
            <OfferGroup title="1st half and quarters">
              {lines.derivatives.map((offer) => (
                <OfferRow key={offer.id} league={league} game={game} offer={offer} />
              ))}
            </OfferGroup>
          ) : null}
        </div>
      )}
    </div>
  );
}

function OfferGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-card px-3 py-3">
      <h3 className="mb-2 text-label font-semibold text-fg-soft">{title}</h3>
      <ul className="space-y-1.5">{children}</ul>
    </section>
  );
}

function OfferRow({ league, game, offer }: { league: string; game: Game; offer: GameLineOffer }) {
  const { legs, toggle } = useSlip();
  const book = useSportsbook(offer.book);
  const leg = offerLeg(league, game, offer);
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <li className="flex items-center gap-3 rounded-lg bg-inset px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-body font-medium text-fg">{offer.title}</p>
        <TrendRecord offer={offer} />
      </div>
      {offer.price !== 0 ? (
        <PriceButton
          saved={saved}
          best={offer.isBest}
          onToggle={() => toggle(leg)}
          label={`${offer.slipTitle} at ${formatOdds(offer.price)}, ${book?.name ?? offer.book}`}
          rest="bg-raised text-fg hover:bg-active"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-2.5 font-mono text-label"
          {...flashKey(standOutTargets.offer(offer.id))}
        >
          <span className="font-semibold">{formatOdds(offer.price)}</span>
          <BookBadge book={offer.book} />
        </PriceButton>
      ) : null}
    </li>
  );
}

/** The line's record, green when it has hit often enough to note. An empty record says so in words. */
function TrendRecord({ offer }: { offer: GameLineOffer }) {
  const games = offer.trend.wins + offer.trend.losses;
  const rate = games > 0 ? offer.trend.wins / games : null;
  return (
    <span className={cn("shrink-0 text-caption tabular-nums", rate === null ? "text-fg-muted" : rate >= FAVORABLE_HIT_RATE ? "text-good-fg" : "text-fg-muted")}>
      {rate === null ? "No games yet" : `${offer.trend.wins}-${offer.trend.losses} ${offer.trend.label} · ${formatPercent(rate)}`}
    </span>
  );
}
