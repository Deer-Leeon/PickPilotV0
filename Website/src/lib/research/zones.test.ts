import { describe, expect, it } from "vitest";
import { zoneRows, type ZoneShare } from "./zones";

const hart: ZoneShare[] = [
  { zone: "paint", share: 10, oppRank: 4 },
  { zone: "atb3", share: 41, oppRank: 8 },
  { zone: "lc3", share: 9, oppRank: null },
];

describe("zoneRows", () => {
  it("lists the zones with data in reading order", () => {
    expect(zoneRows(hart).map((row) => row.id)).toEqual(["atb3", "paint", "lc3"]);
  });

  it("carries the opponent's rank and leaves an unknown one null", () => {
    const rows = zoneRows(hart);
    expect(rows[0]).toMatchObject({ share: 41, oppRank: 8, partnerShare: null });
    expect(rows[2]).toMatchObject({ share: 9, oppRank: null });
  });

  it("adds the partner's share, and keeps a zone only he has without making his partner's zero", () => {
    const rows = zoneRows(hart, [
      { zone: "atb3", share: 29, oppRank: 3 },
      { zone: "mid", share: 15, oppRank: 3 },
    ]);
    expect(rows.map((row) => row.id)).toEqual(["atb3", "paint", "lc3", "mid"]);
    expect(rows[0]?.partnerShare).toBe(29);
    expect(rows[1]?.partnerShare).toBeNull();
    expect(rows[3]).toMatchObject({ share: null, oppRank: null, partnerShare: 15 });
  });

  it("is empty when neither player has zones", () => {
    expect(zoneRows([], [])).toEqual([]);
  });
});
