import { describe, expect, it } from "vitest";
import { BUSY_ROUND_MS, LIVE_ROUND_MS, QUIET_ROUND_CAP_MS, roundWaitMs, TRIAL_ROUND_MS } from "./keepPace";

const now = 1_000_000;
const base = { live: false, quiet: false, limit: 600, remaining: 10, resetAt: 0, now, startedAt: now, nextDueAt: null };

describe("roundWaitMs", () => {
  it("waits out the rest of a two-second live round", () => {
    expect(roundWaitMs({ ...base, live: true, startedAt: now - 400, now })).toBe(LIVE_ROUND_MS - 400);
    expect(roundWaitMs({ ...base, live: true, startedAt: now - 2_500, now })).toBe(0);
  });

  it("keeps a one-second pause near tip, and the trial's five seconds", () => {
    expect(roundWaitMs(base)).toBe(BUSY_ROUND_MS);
    expect(roundWaitMs({ ...base, limit: 5 })).toBe(TRIAL_ROUND_MS);
  });

  it("waits until the next due clock when quiet, capped at 15 seconds", () => {
    expect(roundWaitMs({ ...base, quiet: true, nextDueAt: now + 4_000 })).toBe(4_000);
    expect(roundWaitMs({ ...base, quiet: true, nextDueAt: now })).toBe(BUSY_ROUND_MS);
    expect(roundWaitMs({ ...base, quiet: true, nextDueAt: now + 40_000 })).toBe(QUIET_ROUND_CAP_MS);
    expect(roundWaitMs({ ...base, quiet: true, nextDueAt: null })).toBe(QUIET_ROUND_CAP_MS);
  });

  it("waits for the rate-limit reset before any other pause", () => {
    expect(roundWaitMs({ ...base, remaining: 0, resetAt: now + 2_000 })).toBe(2_250);
  });
});
