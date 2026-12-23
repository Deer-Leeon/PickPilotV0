/** How long after a failed publish the next may start: 15 seconds, doubled each time, up to five minutes. */
export function publishWait(failures: number): number {
  return failures === 0 ? 0 : Math.min(15_000 * 2 ** (failures - 1), 5 * 60_000);
}
