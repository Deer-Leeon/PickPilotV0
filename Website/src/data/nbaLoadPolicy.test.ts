import { describe, expect, it } from "vitest";
import { snapshotCoversRevision, snapshotIsFresh, withTimeout } from "./nbaLoadPolicy";

describe("snapshotIsFresh", () => {
  it("reuses a snapshot checked inside the window", () => {
    expect(snapshotIsFresh(1_000, 1_000 + 2_999)).toBe(true);
  });

  it("asks again once the window has passed", () => {
    expect(snapshotIsFresh(1_000, 1_000 + 3_000)).toBe(false);
  });

  it("does not treat a never-checked snapshot as fresh", () => {
    expect(snapshotIsFresh(0, 5_000)).toBe(false);
  });
});

describe("snapshotCoversRevision", () => {
  it("does not treat a timed-out revision read as current", () => {
    expect(snapshotCoversRevision(230, null)).toBe(false);
  });

  it("keeps the snapshot when it is already at the live revision", () => {
    expect(snapshotCoversRevision(230, 230)).toBe(true);
  });

  it("asks for a new download when the live revision has moved", () => {
    expect(snapshotCoversRevision(229, 230)).toBe(false);
  });
});

describe("withTimeout", () => {
  it("returns the value when the work finishes in time", async () => {
    await expect(withTimeout(Promise.resolve(230), 50)).resolves.toBe(230);
  });

  it("returns null when the work is slower than the wait", async () => {
    const slow = new Promise<number>((resolve) => {
      setTimeout(() => resolve(230), 40);
    });
    await expect(withTimeout(slow, 10)).resolves.toBeNull();
  });

  it("returns null when the work rejects", async () => {
    await expect(withTimeout(Promise.reject(new Error("revision")), 50)).resolves.toBeNull();
  });
});
