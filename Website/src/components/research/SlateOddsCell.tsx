"use client";

import { useSearchParams } from "next/navigation";
import { BookBadge } from "@/components/media/BookBadge";
import { useSportsbook } from "@/components/media/sportsbooks";
import { oddsPrice, PriceButton } from "@/components/research/PriceButton";
import type { Game } from "@/data/types";
import { boardLeg, type BoardMarket, type BoardSide } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatOdds } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { slateCell, type SlateCell } from "@/lib/research/studio/slateCell";
import { seasonFromQuery } from "@/lib/season";

export type SlateCellLayout = "row" | "stack" | "chip";

/** A design's price tile: the tile's own classes, its resting fill, and the shape of an empty cell. */
export interface SlateCellLook {
  tile: string;
  /** Fill and text colour when not saved. PriceButton's default when left out. */
  rest?: string;
  empty: string;
  /** In the stacked phone layout, put the book on its own line under the figures. */
  bookBelow?: boolean;
  /** The line over the price, centered. No book tile and no Best tag. */
  plain?: boolean;
  /** A shorter stack, for a card that sits on top of the map. */
  compact?: boolean;
}

/**
 * One price on a slate, with the book it comes from. Pressing it saves the
 * pick to the slip. `row` puts everything on one line for a table; `stack`
 * puts the line over the price for a phone's narrow columns; `chip` is the
 * small copy in a sticky header. A chip is never a stand-out's target, so the
 * frame always lands on the full table.
 */
export function SlateOddsCell({
  league,
  game,
  market,
  side,
  layout,
  look,
}: {
  league: string;
  game: Game;
  market: BoardMarket;
  side: BoardSide;
  layout: SlateCellLayout;
  look: SlateCellLook;
}) {
  const cell = slateCell(game, market, side);
  if (!cell) {
    return (
      <span className={cn("block", look.empty, layout === "chip" ? "h-8" : look.compact ? "h-7" : "h-10")}>
        <span className="sr-only">No line posted</span>
      </span>
    );
  }
  return <PostedCell league={league} game={game} market={market} side={side} cell={cell} layout={layout} look={look} />;
}

const LAYOUT_CLASS: Record<SlateCellLayout, string> = {
  row: "h-10 justify-start px-2.5",
  stack: "flex-col gap-1 px-1.5 py-2",
  // Important: the button's own padding and gap would otherwise win, and a chip has no room for them.
  chip: "h-8 justify-start gap-1! px-1.5! text-caption! @4xl:px-2! @4xl:text-label!",
};

/** A chip has no room for the check; its saved fill says it alone. */
const CHECK_CLASS: Record<SlateCellLayout, string | undefined> = {
  row: undefined,
  stack: "absolute top-1.5 right-1.5 size-3",
  chip: "hidden",
};

function PostedCell({
  league,
  game,
  market,
  side,
  cell,
  layout,
  look,
}: {
  league: string;
  game: Game;
  market: BoardMarket;
  side: BoardSide;
  cell: SlateCell;
  layout: SlateCellLayout;
  look: SlateCellLook;
}) {
  const { legs, toggle } = useSlip();
  const book = useSportsbook(cell.book);
  const season = seasonFromQuery(useSearchParams().get("season"));
  const leg = boardLeg(league, game, market, side, season);
  if (!leg) return null;
  const saved = legs.some((item) => item.id === leg.id);
  const figure = cell.line ? (look.plain ? plainLine(cell.line) : cell.line) : formatOdds(cell.price);
  const price = cell.line ? formatOdds(cell.price) : null;
  const team = side === "away" ? game.away.team.abbr : side === "home" ? game.home.team.abbr : null;

  return (
    <PriceButton
      saved={saved}
      best={look.plain ? false : cell.isBest}
      onToggle={() => toggle(leg)}
      label={look.plain ? `${leg.title} at ${formatOdds(cell.price)}` : `${leg.title} at ${formatOdds(cell.price)}, ${book?.name ?? cell.book}`}
      rest={look.rest}
      check={look.plain ? "none" : undefined}
      className={cn(
        look.tile,
        look.plain
          ? cn(
              "flex h-full w-full items-center justify-center gap-0",
              look.compact ? "min-h-7 flex-row py-1" : "min-h-12 flex-col py-1.5",
            )
          : cn("w-full", LAYOUT_CLASS[layout]),
      )}
      checkClassName={cn("size-3.5 shrink-0", CHECK_CLASS[layout])}
      {...(layout === "chip" ? {} : flashKey(standOutTargets.offer(leg.id)))}
    >
      {look.plain ? (
        look.compact ? (
          <span className="flex items-baseline justify-center gap-1 leading-none whitespace-nowrap">
            <span className="font-semibold">{figure}</span>
            {price ? <span className={cn(oddsPrice, "text-caption")}>{price}</span> : null}
          </span>
        ) : (
          <>
            <span className="font-semibold leading-tight">{figure}</span>
            {price ? <span className={cn(oddsPrice, "text-label leading-tight")}>{price}</span> : null}
          </>
        )
      ) : null}
      {look.plain ? null : layout === "chip" ? (
        <>
          <span className="flex min-w-0 items-baseline gap-1 whitespace-nowrap">
            {/* The team only fits once the header is wide; the row's order (away, then home) says it otherwise. */}
            {team ? <span className="hidden text-fg-muted @5xl:inline">{team}</span> : null}
            <span className="font-semibold">{figure}</span>
            {price ? <span className={oddsPrice}>{price}</span> : null}
          </span>
          <BookBadge book={cell.book} className="ml-auto" />
        </>
      ) : layout === "row" ? (
        <>
          <span className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
            <span className="font-semibold">{figure}</span>
            {price ? <span className={oddsPrice}>{price}</span> : null}
          </span>
          <BookBadge book={cell.book} className="ml-auto" />
        </>
      ) : (
        <>
          <span className="font-semibold whitespace-nowrap">{figure}</span>
          {look.bookBelow ? (
            <>
              {price ? <span className={cn(oddsPrice, "text-label")}>{price}</span> : null}
              <BookBadge book={cell.book} />
            </>
          ) : (
            <span className="flex items-center gap-1 whitespace-nowrap">
              {price ? <span className={cn(oddsPrice, "text-label")}>{price}</span> : null}
              <BookBadge book={cell.book} />
            </span>
          )}
        </>
      )}
    </PriceButton>
  );
}

/** "O 224.5" reads as "o224.5", the short form on the board. */
function plainLine(line: string): string {
  if (line.startsWith("O ")) return `o${line.slice(2)}`;
  if (line.startsWith("U ")) return `u${line.slice(2)}`;
  return line;
}
