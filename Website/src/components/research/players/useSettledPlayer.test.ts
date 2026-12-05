import { describe, expect, it } from "vitest";
import { samePartner } from "./useSettledPlayer";

describe("samePartner", () => {
  it("treats a missing partner and an empty one as the same slot", () => {
    expect(samePartner(null, null)).toBe(true);
    expect(samePartner(undefined, null)).toBe(true);
    expect(samePartner(null, undefined)).toBe(true);
  });

  it("matches on the player id", () => {
    expect(samePartner({ id: "miles-mcbride" }, { id: "miles-mcbride" })).toBe(true);
    expect(samePartner({ id: "miles-mcbride" }, { id: "jalen-brunson" })).toBe(false);
    expect(samePartner({ id: "miles-mcbride" }, null)).toBe(false);
  });
});
