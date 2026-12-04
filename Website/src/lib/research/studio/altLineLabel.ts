import type { GameLineMarket, TrendRecord } from "@/data/types";
import { formatPercent } from "@/lib/format";
/** "BOS 1st Half -2.5" becomes "BOS 1H -2.5"; "1st Quarter Over 56.5" becomes "1Q O 56.5". */
export function compactDerivativeTitle(offer: { market: GameLineMarket; title: string }): string {
  return offer.market === "h1_spread"
    ? offer.title.replace("1st Half", "1H")
    : offer.market === "q1_total"
      ? offer.title.replace("1st Quarter Over", "1Q O").replace("1st Quarter Under", "1Q U").replace("1st Quarter", "1Q")
      : offer.title;
}

/** 9-3 "1H ATS" becomes "75% 1H ATS". A trend with no games is left blank. */
export function trendHitLabel(trend: TrendRecord): string | null {
  const games = trend.wins + trend.losses;
  if (games <= 0) return null;
  return `${formatPercent(trend.wins / games)} ${trend.label}`;
}
