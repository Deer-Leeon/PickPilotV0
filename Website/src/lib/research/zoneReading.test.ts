import { describe, expect, it } from "vitest";
import type { ZoneShare } from "./zones";
import { zoneReading } from "./zoneReading";

const okoro: ZoneShare[] = [
  { zone: "paint", share: 44, oppRank: 5 },
  { zone: "atb3", share: 20, oppRank: 27 },
  { zone: "rc3", share: 18, oppRank: 27 },
  { zone: "lc3", share: 16, oppRank: 21 },
];

describe("zoneReading", () => {
  it("names the zone he uses most, then the toughest and softest ranks among the zones he uses", () => {
    expect(zoneReading(okoro, "Orlando")).toBe(
      "44% of his shots are in the paint. Orlando is 5th against the paint and 27th above the break.",
    );
  });

  it("keeps a tied softest zone to the one that comes first in the list", () => {
    expect(zoneReading(okoro, "Orlando")).toContain("27th above the break");
    expect(zoneReading(okoro, "Orlando")).not.toContain("right corner");
  });

  it("says there is no zone data when he has no shares", () => {
    expect(zoneReading([], "Orlando")).toBe("No zone data.");
    expect(zoneReading([{ zone: "paint", share: Number.NaN, oppRank: 5 }], "Orlando")).toBe("No zone data.");
  });

  it("stops after the share when none of his zones has a rank", () => {
    expect(zoneReading([{ zone: "atb3", share: 41, oppRank: null }], "Boston")).toBe("41% of his shots are above the break.");
  });

  it("gives the rank of a zone he uses when that rank is not on the zone he uses most", () => {
    expect(zoneReading([
      { zone: "lc3", share: 30, oppRank: null },
      { zone: "paint", share: 10, oppRank: 4 },
      { zone: "atb3", share: 20, oppRank: 28 },
    ], "Orlando")).toBe("30% of his shots are from the left corner. Orlando is 4th against the paint and 28th above the break.");
  });

  it("puts the one rank in the same sentence when every zone he uses shares it", () => {
    expect(zoneReading([
      { zone: "atb3", share: 40, oppRank: 12 },
      { zone: "paint", share: 10, oppRank: 12 },
    ], "Miami")).toBe("40% of his shots are above the break. Miami is 12th above the break.");
  });

  it("names the zone he uses most, then a tougher zone and a softer one", () => {
    expect(zoneReading([
      { zone: "mid", share: 40, oppRank: 15 },
      { zone: "paint", share: 10, oppRank: 2 },
      { zone: "atb3", share: 20, oppRank: 28 },
    ], "Miami")).toBe("40% of his shots are from mid-range. Miami is 15th from mid-range, 2nd against the paint, and 28th above the break.");
  });

  it("uses the ordinal for 21, 22 and 23", () => {
    expect(zoneReading([{ zone: "paint", share: 50, oppRank: 21 }], "Orlando")).toBe("50% of his shots are in the paint. Orlando is 21st against the paint.");
    expect(zoneReading([{ zone: "paint", share: 50, oppRank: 22 }], "Orlando")).toContain("22nd");
    expect(zoneReading([{ zone: "paint", share: 50, oppRank: 23 }], "Orlando")).toContain("23rd");
    expect(zoneReading([{ zone: "rc3", share: 50, oppRank: 3 }], "Orlando")).toBe("50% of his shots are from the right corner. Orlando is 3rd from the right corner.");
  });
});
