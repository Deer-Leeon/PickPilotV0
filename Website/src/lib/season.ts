/** The two saved seasons. 2026 is 2026-27 and the default. 2025 is 2025-26. */
export const SEASONS = [2026, 2025] as const;
export type SeasonYear = (typeof SEASONS)[number];

export const DEFAULT_SEASON: SeasonYear = 2026;

/** A night before the 2026-27 opener belongs to 2025-26. */
export function seasonOfDate(date: string): SeasonYear {
  return date < "2026-08-01" ? 2025 : 2026;
}

/** `season=2025` selects last season. Anything else, including no param, is 2026. */
export function seasonFromQuery(value: unknown): SeasonYear {
  return value === "2025" ? 2025 : DEFAULT_SEASON;
}
