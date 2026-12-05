import type { Game, GameLineOffer, TrendRecord } from "@/data/types";
import { formatPercent } from "@/lib/format";

/** "NYK ATS: 8-3 (73%)". A trend with no games is left out. */
export function atsLabel(abbr: string, trend: TrendRecord): string | null {
  const record = recordLabel(trend);
  return record ? `${abbr} ATS: ${record}` : null;
}

/** "Game O/U: 7-5 Over (58%)". */
export function overLabel(trend: TrendRecord): string | null {
  const games = trend.wins + trend.losses;
  if (games <= 0) return null;
  return `Game O/U: ${trend.wins}-${trend.losses} Over (${formatPercent(trend.wins / games)})`;
}

/** "BOS 1H ATS: 9-3 (75%)". */
export function halfLabel(abbr: string, trend: TrendRecord): string | null {
  const record = recordLabel(trend);
  return record ? `${abbr} 1H ATS: ${record}` : null;
}

/** The four stored betting records, with any empty sample left out. */
export function bettingTrends(game: Game, spread: readonly GameLineOffer[], total: readonly GameLineOffer[], derivatives: readonly GameLineOffer[]): string[] {
  const away = spread.find((offer) => offer.side === "away");
  const home = spread.find((offer) => offer.side === "home");
  const over = total.find((offer) => offer.side === "over");
  const half = derivatives.find((offer) => offer.market === "h1_spread");
  const halfAbbr = half && (half.side === "away" || half.side === "home") ? game[half.side].team.abbr : null;
  return [
    away ? atsLabel(game.away.team.abbr, away.trend) : null,
    home ? atsLabel(game.home.team.abbr, home.trend) : null,
    over ? overLabel(over.trend) : null,
    half && halfAbbr ? halfLabel(halfAbbr, half.trend) : null,
  ].filter((pill): pill is string => pill !== null);
}

function recordLabel(trend: TrendRecord): string | null {
  const games = trend.wins + trend.losses;
  if (games <= 0) return null;
  return `${trend.wins}-${trend.losses} (${formatPercent(trend.wins / games)})`;
}
