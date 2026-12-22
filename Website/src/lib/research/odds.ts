/** American odds helpers. Prices are stored as signed integers: -110, +164. */

/** -110 -> "-110", 164 -> "+164" */
export function formatOdds(price: number): string {
  return price > 0 ? `+${price}` : `${price}`;
}

/** 4.5 -> "+4.5", -4.5 -> "-4.5", 0 -> "PK" */
export function formatSpread(line: number): string {
  if (line === 0) return "PK";
  return line > 0 ? `+${line}` : `${line}`;
}

/** The break-even probability a price implies, vig included. -110 -> 0.524 */
export function impliedProbability(price: number): number {
  return price < 0 ? -price / (-price + 100) : 100 / (price + 100);
}

/** Converts a probability back to the nearest American price. */
export function probabilityToAmerican(probability: number): number {
  const p = Math.min(0.99, Math.max(0.01, probability));
  const price = p >= 0.5 ? -(p / (1 - p)) * 100 : ((1 - p) / p) * 100;
  return Math.round(price);
}

/** Both sides of a moneyline with the vig taken out. The shares add to 1. */
export interface NoVig {
  awayShare: number;
  homeShare: number;
  awayPrice: number;
  homePrice: number;
}

/**
 * The posted moneyline with the vig taken out.
 * A missing price, or a price of 0, is no reading.
 */
export function noVig(awayPrice: number | null, homePrice: number | null): NoVig | null {
  if (awayPrice === null || homePrice === null || awayPrice === 0 || homePrice === 0) return null;
  const away = impliedProbability(awayPrice);
  const home = impliedProbability(homePrice);
  const sum = away + home;
  if (sum <= 0) return null;
  const awayShare = away / sum;
  const homeShare = home / sum;
  return {
    awayShare,
    homeShare,
    awayPrice: probabilityToAmerican(awayShare),
    homePrice: probabilityToAmerican(homeShare),
  };
}

/**
 * Each side's win chance in percent, to a tenth. Counted in tenths so the
 * two always add to exactly 100.0.
 */
export function winPercents(reading: NoVig): { away: number; home: number } {
  const away = Math.round(reading.awayShare * 1000);
  return { away: away / 10, home: (1000 - away) / 10 };
}

/** 33.1 -> "33.1%", 50 -> "50.0%" */
export function formatWinPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
