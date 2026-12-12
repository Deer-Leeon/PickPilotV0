import type { PropWindow } from "./propWindows";

/** The fields the chart needs from a played game or a night he missed. */
export interface ChartGame {
  id: string;
  date: string;
  opponentAbbr: string;
  opponentLogoKey: string | null;
  isHome: boolean;
}

export type ChartColumn<T extends ChartGame> = (T & { played: true }) | (ChartGame & { played: false });

/**
 * The columns for one window.
 *
 * Last 5 and last 10 keep a missed night only when it falls inside the played
 * games already chosen. Season and head to head keep every missed night they
 * were given, including one after the last game he played. A window with no
 * played games stays empty: a miss is not a sample of zero.
 */
export function chartColumns<T extends ChartGame>(sample: readonly T[], missed: readonly ChartGame[], window: PropWindow): ChartColumn<T>[] {
  if (sample.length === 0) return [];
  const first = sample[0]?.date ?? "";
  const last = sample[sample.length - 1]?.date ?? "";
  const inside = window === "l5" || window === "l10" ? missed.filter((game) => game.date >= first && game.date <= last) : missed;
  const playedIds = new Set(sample.map((game) => game.id));
  const gaps = inside.filter((game) => !playedIds.has(game.id));
  const columns: ChartColumn<T>[] = [...sample.map((game) => ({ ...game, played: true as const })), ...gaps.map((game) => ({ ...game, played: false as const }))];
  columns.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return columns;
}
