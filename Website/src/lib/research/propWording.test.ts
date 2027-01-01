import { describe, expect, it } from "vitest";
import { propPrices } from "./propPrices";
import { hitCount, isMilestoneLabel, lineLabel, lineNumber, pickLabel, pickShort, rowLineLabel, sideWord, spokenSide, worded, yesNoRate } from "./propWording";

const pts = { stat: "PTS", line: 24.5 } as const;
const rung = { stat: "Q1REB", line: 1.5, milestone: true } as const;
const dd = { stat: "DD", line: 0.5 } as const;
const pickem = { stat: "FSUD", line: 35.15, book: "UD" } as const;

describe("prop wording", () => {
  it("names a pick", () => {
    expect(pickLabel(pts)).toBe("Over 24.5 PTS");
    expect(pickLabel(pts, "under")).toBe("Under 24.5 PTS");
    expect(pickLabel(rung)).toBe("2+ 1Q REB");
    expect(pickLabel(dd)).toBe("Double-double");
    expect(pickLabel(pickem)).toBe("More 35.15 UD FS");
    expect(sideWord(pickem, "under")).toBe("Less");
    expect(sideWord(rung, "over")).toBe("Yes");
    expect([pickShort(pts), pickShort(rung), pickShort(dd), pickShort(pickem)]).toEqual(["OVER", "2+", "YES", "MORE"]);
  });

  it("names a line and a record", () => {
    expect(lineNumber(rung)).toBe("2+");
    expect(lineLabel(dd)).toBe("DD");
    expect(rowLineLabel({ stat: "PTS", line: null })).toBeNull();
    expect(yesNoRate(6, 10)).toBe("In 6 of 10");
    expect(yesNoRate(0, 0)).toBe("No matching games");
    expect(hitCount(pts, 6, 10)).toBe("Over in 6 of 10");
    expect(hitCount(dd, 6, 10)).toBe("In 6 of 10");
    expect(spokenSide(pts, "over")).toBe("over 24.5 PTS");
    expect(isMilestoneLabel(pickLabel(rung))).toBe(true);
    expect(isMilestoneLabel(pickLabel(pts))).toBe(false);
    expect(worded({ ...pts, over: { book: "PP" } }).book).toBe("PP");
  });

  it("draws pick'em sides without a price and milestones with one side", () => {
    expect(propPrices({ ...pickem, overPrice: null, underPrice: null })?.sides.map((side) => [side.label, side.price])).toEqual([["More", ""], ["Less", ""]]);
    expect(propPrices({ ...rung, overPrice: 120, underPrice: null, book: "FD" })).toMatchObject({ line: "2+ 1Q REB", sides: [{ side: "yes", price: "+120" }] });
  });
});
