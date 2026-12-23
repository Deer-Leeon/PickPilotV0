import { describe, expect, it } from "vitest";
import { manifestDue } from "./manifestDue";

const base = { now: 10_000, arrived: 10_000, freshUntil: 12_000, downUntil: 0, askedAt: 9_000, held: 5, seen: 5 };

describe("manifestDue", () => {
  it("uses the held manifest while it is fresh and no older than what the reader saw", () => {
    expect(manifestDue(base)).toBe(false);
    expect(manifestDue({ ...base, seen: 0 })).toBe(false);
    expect(manifestDue({ ...base, now: 12_000 })).toBe(true);
  });

  it("asks before answering a reader who has seen newer data", () => {
    expect(manifestDue({ ...base, seen: 6 })).toBe(true);
  });

  it("does not ask again for one reader, or while Storage is down", () => {
    expect(manifestDue({ ...base, seen: 6, now: 10_200, askedAt: 10_050 })).toBe(false);
    expect(manifestDue({ ...base, seen: 6, downUntil: 20_000 })).toBe(false);
  });
});
