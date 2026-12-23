const EVERY_MS = 10 * 60_000;
const LONGEST_MS = 2 * 60 * 60_000;

/** How long after a run started the next may start: ten minutes, doubled for each failure in a row, up to two hours. */
export function syncWait(failures: number): number {
  return Math.min(EVERY_MS * 2 ** failures, LONGEST_MS);
}
