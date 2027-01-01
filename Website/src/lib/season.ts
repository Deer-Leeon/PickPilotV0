/** The three saved seasons. 2026 is 2026-27 and the slate. 2025 and 2024 are a player's history. */
export const SEASONS = [2026, 2025, 2024] as const;
export type SeasonYear = (typeof SEASONS)[number];

export const DEFAULT_SEASON: SeasonYear = 2026;

/** 2025-26. A player's earlier games, not a slate of its own. */
export const PRIOR_SEASON: SeasonYear = 2025;

/** 2024-25. Older history for the Players chart, not a slate of its own. */
export const OLDER_SEASON: SeasonYear = 2024;

/** A night before the 2025-26 opener belongs to 2024-25. A night before the 2026-27 opener belongs to 2025-26. */
export function seasonOfDate(date: string): SeasonYear {
  if (date < "2025-08-01") return 2024;
  return date < "2026-08-01" ? 2025 : 2026;
}

/** The slate is always 2026-27. `season=2025` and anything else open this season. */
export function seasonFromQuery(value: unknown): SeasonYear {
  if (value === "2025") return DEFAULT_SEASON;
  return DEFAULT_SEASON;
}
