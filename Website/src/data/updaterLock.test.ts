import { describe, expect, it } from "vitest";
import { LOCK_STALE_MS, lockOpen } from "./updaterLock";

const now = Date.parse("2026-12-24T12:00:00Z");
const row = (holder: string, ageMs: number) => ({ holder, renewed_at: new Date(now - ageMs).toISOString() });

describe("lockOpen", () => {
  it("lets the first holder take an empty lock, and the same holder keep it", () => {
    expect(lockOpen(null, "mac", now)).toBe(true);
    expect(lockOpen(row("mac", 10_000), "mac", now)).toBe(true);
  });

  it("keeps a second holder out while the first is still renewing", () => {
    expect(lockOpen(row("mac", 10_000), "railway", now)).toBe(false);
  });

  it("lets another holder take a lock that went quiet", () => {
    expect(lockOpen(row("mac", LOCK_STALE_MS), "railway", now)).toBe(true);
  });
});
