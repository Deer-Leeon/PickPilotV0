import { impliedProbability } from "./odds";

/** American price to decimal odds. An unposted price (0) is left out. */
export function decimalFromAmerican(price: number): number | null {
  if (price === 0) return null;
  return price > 0 ? price / 100 + 1 : 100 / Math.abs(price) + 1;
}

/** Decimal odds back to the nearest American price. */
export function decimalToAmerican(decimal: number): number | null {
  const profit = decimal - 1;
  if (profit <= 0) return null;
  return decimal >= 2 ? Math.round(profit * 100) : Math.round(-100 / profit);
}

/** Combined decimal price of every posted leg. No posted prices means no parlay. */
export function parlayDecimal(prices: readonly number[]): number | null {
  const factors = prices.map(decimalFromAmerican).filter((value): value is number => value !== null);
  if (factors.length === 0) return null;
  return factors.reduce((product, factor) => product * factor, 1);
}

/**
 * Each moneyline's share of the two implied probabilities, vig removed.
 * Either unposted price leaves the split out.
 */
export function fairWinPercents(awayPrice: number, homePrice: number): { away: number; home: number } | null {
  if (awayPrice === 0 || homePrice === 0) return null;
  const away = impliedProbability(awayPrice);
  const home = impliedProbability(homePrice);
  const sum = away + home;
  if (sum <= 0) return null;
  const awayPercent = Math.round((away / sum) * 100);
  return { away: awayPercent, home: 100 - awayPercent };
}
