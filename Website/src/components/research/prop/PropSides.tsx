"use client";

import { BookBadge } from "@/components/media/BookBadge";
import { PriceButton } from "@/components/research/PriceButton";
import { SIDE_TONE_PRESS } from "@/components/research/sideTone";
import type { PlayerGameLogEntry, PlayerProp } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { computeHitRate } from "@/lib/research/hitRate";
import { formatOdds } from "@/lib/research/odds";
import { isPickem } from "@/lib/research/propBooks";
import { sideWord, spokenSide, worded } from "@/lib/research/propWording";
import { statValues } from "@/lib/research/stats";

/** A design's price tile: the tile's own classes and, optionally, its resting fill. */
export interface PriceLook {
  tile: string;
  /** Fill and text colour when not saved. PriceButton's default when left out. */
  rest?: string;
  /** Book marks beside the price. Left off where a design shows the price alone. */
  books?: boolean;
  /** Green for Over and red for Under until saved. */
  tinted?: boolean;
}

type Layout = "stack" | "inline";

const LAYOUT_CLASS: Record<Layout, string> = {
  stack: "flex-col gap-0 px-2.5 py-1.5 text-label",
  inline: "gap-1.5! px-2.5! py-1.5! text-label!",
};

interface PropSidesProps {
  league: string;
  playerId: string;
  playerName: string;
  /** "vs BOS" or "@ BOS", as the slip shows it. */
  matchup: string;
  prop: PlayerProp;
  log: readonly PlayerGameLogEntry[];
  look: PriceLook;
  layout?: Layout;
}

/** A market's Over and Under prices. The slip carries the full-season record, so a pick reads the same wherever it was added. */
export function PropSides({ log, prop, ...rest }: PropSidesProps) {
  const rate = computeHitRate(statValues(log, prop.stat), prop.line);
  return (
    <>
      <PropSideButton {...rest} prop={prop} side="over" hits={rate.hits} sample={rate.total} />
      <PropSideButton {...rest} prop={prop} side="under" hits={rate.misses} sample={rate.total} />
    </>
  );
}

function PropSideButton({
  league,
  playerId,
  playerName,
  matchup,
  prop,
  side,
  hits,
  sample,
  look,
  layout = "stack",
}: Omit<PropSidesProps, "log"> & { side: "over" | "under"; hits: number; sample: number }) {
  const { legs, toggle } = useSlip();
  const quote = prop[side];
  if (!quote) return null;
  const { book } = quote;
  const unpriced = isPickem(book);
  if (quote.price === 0 && !unpriced) return null;
  const price = unpriced ? null : quote.price;
  const leg = propLeg({ league, playerId, playerName, stat: prop.stat, line: prop.line, side, price, book, matchup, hits, sample, milestone: prop.milestone });
  const saved = legs.some((item) => item.id === leg.id);
  const words = { ...worded(prop), book };
  const word = sideWord(words, side);
  const at = [price === null ? "" : formatOdds(price), look.books === false ? "" : book].filter(Boolean).join(" ");
  return (
    <PriceButton
      saved={saved}
      onToggle={() => toggle(leg)}
      label={`${playerName} ${spokenSide(words, side)}${at ? ` at ${at}` : ""}`}
      rest={look.tinted ? SIDE_TONE_PRESS[side] : look.rest}
      className={cn(look.tile, LAYOUT_CLASS[layout])}
      checkClassName="size-3.5 shrink-0"
    >
      <span className="font-semibold tabular-nums">
        {price === null ? word : `${word} ${formatOdds(price)}`}
      </span>
      {look.books === false ? null : <BookBadge book={book} className={layout === "stack" ? "mt-1" : undefined} />}
    </PriceButton>
  );
}
