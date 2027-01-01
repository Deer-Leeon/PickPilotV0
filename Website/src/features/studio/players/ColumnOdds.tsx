"use client";

import { BookBadge } from "@/components/media/BookBadge";
import { useSportsbook } from "@/components/media/sportsbooks";
import { INJURY_MARK_SLOT, InjuryMark, InjuryNote } from "@/components/research/InjuryMark";
import { SIDE_TONE } from "@/components/research/sideTone";
import { cn } from "@/lib/cn";
import type { InjuryMark as Mark } from "@/lib/research/injuryMark";
import type { UnlinedForm } from "@/lib/research/broadcast/unlinedForm";
import { propPrices, type PricedLine, type PropPrices } from "@/lib/research/propPrices";

/** The width the column's list is drawn at. `ColumnOdds` sizes its type from it. */
export const COLUMN_LIST = "@container/column";

/** The column beside the chart. It widens once the page can spare the room. */
export const COLUMN_WIDTH = "@3xl/page:w-72 @5xl/page:w-80";

/**
 * A row with a headshot, a name and `ColumnOdds` under the name. In a narrow
 * list the odds take the row's whole width, so the book, line and prices stay
 * on one line.
 */
export const ODDS_ROW = "grid grid-cols-[auto_minmax(0,1fr)] items-center";
export const ODDS_ROW_AVATAR = "@min-[18.5rem]/column:row-span-2";
export const ODDS_ROW_ODDS = "col-span-2 @min-[18.5rem]/column:col-span-1 @min-[18.5rem]/column:col-start-2";

/**
 * A row with an injury mark. A button cannot sit inside a link, so the link
 * leaves a slot at the end of its name line and `RowMark` lies over that slot
 * as its sibling. Both are placed from the row's edges: at the top when more
 * sits under the name, and in the middle otherwise.
 */
export const MARKED_ROW = "relative";
/** Keeps the name line at the top of a marked row, whatever the headshot beside it needs. */
export const MARKED_LINK = "grid-rows-[auto_1fr]";

/** The room a row's name line leaves for `RowMark`. */
export function RowMarkSlot({ className }: { className?: string }) {
  return <span aria-hidden="true" data-injury-slot="" className={cn(INJURY_MARK_SLOT, className)} />;
}

/** The mark over a row's slot. `inset` repeats the link's padding, and `className` the slot's offset. */
export function RowMark({
  mark,
  id,
  below,
  inset,
  className,
  ...hint
}: {
  mark: Mark;
  /** For the link's `aria-describedby`. */
  id: string;
  below: boolean;
  inset: string;
  className?: string;
  held?: boolean;
  onRelease?: () => void;
  inList?: boolean;
}) {
  return (
    <span className={cn("pointer-events-none absolute inset-0 flex justify-end", below ? "items-start" : "items-center", inset)}>
      <span className={cn("pointer-events-auto flex", className)}>
        <InjuryMark mark={mark} {...hint} />
      </span>
      <InjuryNote mark={mark} id={id} />
    </span>
  );
}

/** A row's prices, with its book's full name for a screen reader. */
export function useColumnOdds(row: PricedLine | null): PropPrices | null {
  const book = useSportsbook(row?.book ?? null);
  return row ? propPrices(row, book?.name) : null;
}

/**
 * A book, its line and its prices, to read only: the row around them is the link.
 * The prices drop under the line when both do not fit beside each other.
 */
export function ColumnOdds({ prices, id, className }: { prices: PropPrices; /** Names the spoken form, for `aria-describedby`. */ id?: string; className?: string }) {
  return (
    <span data-column-odds="" className={cn("mt-1.5 flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 whitespace-nowrap tabular-nums", className)}>
      <span id={id} className="sr-only">
        {prices.spoken}
      </span>
      <span aria-hidden="true" className="flex items-center gap-1.5">
        {prices.book ? (
          <span data-odds-book={prices.book} className="flex">
            <BookBadge book={prices.book} />
          </span>
        ) : null}
        <span data-odds-line="" className="text-label font-semibold text-fg">
          {prices.line}
        </span>
      </span>
      <span aria-hidden="true" className="flex items-center gap-1 text-caption @min-[21rem]/column:text-label">
        {prices.sides.map((side) => (
          <span
            key={side.side}
            data-odds={side.side}
            className={cn("flex items-baseline gap-1 rounded-md px-1.5 py-0.5", side.missing ? "bg-control text-fg-muted" : SIDE_TONE[side.side === "under" ? "under" : "over"])}
          >
            <span>{side.label}</span>
            {side.price ? <span className={side.missing ? undefined : "font-semibold"}>{side.price}</span> : null}
          </span>
        ))}
      </span>
    </span>
  );
}

/** His recent form, where a row has no line to show. */
export function ColumnForm({ form, id, className }: { form: UnlinedForm; id?: string; className?: string }) {
  return (
    <span data-column-form="" className={cn("mt-1 text-caption text-fg-muted tabular-nums", className)}>
      <span id={id} className="sr-only">
        {form.spoken}
      </span>
      <span aria-hidden="true">{form.text}</span>
    </span>
  );
}
