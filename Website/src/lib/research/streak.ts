/** A current run of wins or losses. */
export interface Streak {
  side: "W" | "L";
  length: number;
}

/**
 * The run at the front of a newest-first list of results. A tie or a missing
 * result ends the run. No result at the front means no streak.
 */
export function streakOf(results: readonly ("W" | "L" | null)[]): Streak | null {
  const side = results[0];
  if (!side) return null;
  let length = 0;
  for (const result of results) {
    if (result !== side) break;
    length += 1;
  }
  return { side, length };
}
