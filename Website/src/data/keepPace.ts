const SECOND = 1_000;
/** A live NBA round waits out the rest of two seconds, so a cheap pass cannot spin. */
export const LIVE_ROUND_MS = 2 * SECOND;
/** Near tip, or while a game is on, a paid round still waits one second so tip is seen quickly. */
export const BUSY_ROUND_MS = SECOND;
/** The trial key keeps its five-second pause. */
export const TRIAL_ROUND_MS = 5 * SECOND;
/** Quiet hours wait until the next due clock, and never longer than this. */
export const QUIET_ROUND_CAP_MS = 15 * SECOND;
const PAID_LIMIT = 60;

export interface RoundWait {
  live: boolean;
  quiet: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  now: number;
  startedAt: number;
  /** When the next odds, injury, prop, ESPN or college clock is due. Null when nothing is waiting. */
  nextDueAt: number | null;
}

/** How long to wait after a round. A rate-limit reset still wins. */
export function roundWaitMs(args: RoundWait): number {
  if (args.remaining <= 0 && args.resetAt > args.now) return Math.max(250, args.resetAt - args.now + 250);
  if (args.limit < PAID_LIMIT) return TRIAL_ROUND_MS;
  if (args.live) return Math.max(0, LIVE_ROUND_MS - (args.now - args.startedAt));
  if (!args.quiet) return BUSY_ROUND_MS;
  const untilDue = args.nextDueAt === null ? QUIET_ROUND_CAP_MS : Math.max(0, args.nextDueAt - args.now);
  return Math.min(QUIET_ROUND_CAP_MS, Math.max(BUSY_ROUND_MS, untilDue));
}
