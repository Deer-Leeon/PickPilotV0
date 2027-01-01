import type { BookId, StatId } from "@/data/types";
import { formatOdds } from "./odds";
import { isPickem } from "./propBooks";
import { lineLabel, lineNumber } from "./propWording";
import { STAT_FAMILIES } from "./stats";

export const NO_PRICE = "N/A";

export interface PricedLine {
  stat: StatId | null;
  line: number | null;
  overPrice: number | null;
  /** Absent when the data was packed before under prices were carried. */
  underPrice?: number | null;
  /** Absent when the data was packed before books were carried. */
  book?: BookId | null;
  milestone?: true;
}

export interface PropPrice {
  side: "over" | "under" | "yes";
  /** "O", "U" or "Yes". */
  label: string;
  /** "-110", "+164" or "N/A". Empty on a pick'em site, which has no price. */
  price: string;
  missing: boolean;
}

export interface PropPrices {
  /** "24.5 PTS". A yes or no market has only its name. */
  line: string;
  sides: PropPrice[];
  /** The sportsbook all of it comes from. Null when the data does not say. */
  book: BookId | null;
  /** The same for a screen reader. */
  spoken: string;
}

const WORDS = { over: ["O", "over"], under: ["U", "under"], yes: ["Yes", "yes"] } as const;

/**
 * A prop's line and the prices to draw beside it. Null without a line. A
 * missing or zero price is never a number. `bookName` is spoken in place of
 * the book's code.
 */
export function propPrices({ stat, line, overPrice, underPrice, book = null, milestone }: PricedLine, bookName?: string): PropPrices | null {
  if (stat === null || line === null) return null;
  const family = STAT_FAMILIES[stat];
  const at = book ? [`at ${bookName ?? book}`] : [];
  const shown = lineLabel({ stat, line, milestone });
  const named = family.oneSided ? family.label : `${lineNumber({ line, milestone })} ${family.label}`;
  if (isPickem(book)) {
    return { line: shown, sides: [{ side: "over", label: "More", price: "", missing: false }, { side: "under", label: "Less", price: "", missing: false }], book, spoken: [named, ...at].join(", ") };
  }
  const offered: [PropPrice["side"], number | null][] = family.oneSided || milestone
    ? [["yes", overPrice]]
    : underPrice === undefined
      ? [["over", overPrice]]
      : [["over", overPrice], ["under", underPrice]];
  const sides = offered.map(([side, price]): PropPrice => {
    const missing = !price || !Number.isFinite(price);
    return { side, label: WORDS[side][0], price: missing ? NO_PRICE : formatOdds(price), missing };
  });
  const said = sides.map(({ side, price, missing }) => `${WORDS[side][1]} ${missing ? "not available" : price}`);
  return { line: shown, sides, book, spoken: [named, ...said, ...at].join(", ") };
}
