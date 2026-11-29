import { describe, expect, it } from "vitest";
import { courtZones } from "./broadcastProps";

const four = [
  { zone: "atb3", share: 40, oppRank: 4 },
  { zone: "rc3", share: 11, oppRank: 25 },
  { zone: "paint", share: 10, oppRank: 15 },
  { zone: "lc3", share: 9, oppRank: 21 },
];

describe("courtZones", () => {
  it("keeps a stored mid-range share and its own rank", () => {
    const zones = courtZones([...four, { zone: "mid", share: 14, oppRank: 8 }], 3);
    expect(zones.find((zone) => zone.zone === "mid")).toEqual({ zone: "mid", share: 14, oppRank: 8 });
  });

  it("derives a missing mid-range share from the other four and uses the defense rank", () => {
    expect(courtZones(four, 3).find((zone) => zone.zone === "mid")).toEqual({ zone: "mid", share: 30, oppRank: 3 });
    expect(courtZones(four.map((zone) => ({ ...zone, share: 25 })), 3).find((zone) => zone.zone === "mid")).toBeUndefined();
  });
});
