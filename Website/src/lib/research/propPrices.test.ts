import { describe, expect, it } from "vitest";
import { propPrices, type PricedLine } from "./propPrices";

const line: PricedLine = { stat: "PTS", line: 24.5, overPrice: -110, underPrice: 164 };
const drawn = (change: Partial<PricedLine> = {}) => propPrices({ ...line, ...change })!.sides.map((side) => `${side.label} ${side.price}`);

describe("propPrices", () => {
  it("draws the line and both sides", () => {
    expect(propPrices(line)).toEqual({
      line: "24.5 PTS",
      sides: [
        { side: "over", label: "O", price: "-110", missing: false },
        { side: "under", label: "U", price: "+164", missing: false },
      ],
      book: null,
      spoken: "24.5 Points, over -110, under +164",
    });
  });

  it("reads N/A for a missing or zero price", () => {
    expect(drawn({ underPrice: null })).toEqual(["O -110", "U N/A"]);
    expect(drawn({ overPrice: 0, underPrice: 0 })).toEqual(["O N/A", "U N/A"]);
    expect(propPrices({ ...line, underPrice: null })!.spoken).toBe("24.5 Points, over -110, under not available");
  });

  it("leaves the under side out when the data never carried it", () => {
    expect(drawn({ underPrice: undefined })).toEqual(["O -110"]);
  });

  it("shows one price for a one-sided market", () => {
    expect(propPrices({ stat: "DD", line: 0.5, overPrice: 150, underPrice: null })).toMatchObject({ line: "DD", spoken: "Double-double, yes +150" });
    expect(drawn({ stat: "DD", line: 0.5, overPrice: 150 })).toEqual(["Yes +150"]);
  });

  it("carries the book and speaks its name", () => {
    expect(propPrices({ ...line, book: "DK" }, "DraftKings")).toMatchObject({ book: "DK", spoken: "24.5 Points, over -110, under +164, at DraftKings" });
    expect(propPrices({ ...line, book: "DK" })!.spoken).toMatch(/, at DK$/);
    expect(propPrices({ ...line, book: null }, "DraftKings")!.spoken).toBe("24.5 Points, over -110, under +164");
  });

  it("is nothing without a line", () => {
    expect(propPrices({ ...line, line: null })).toBeNull();
    expect(propPrices({ ...line, stat: null })).toBeNull();
  });
});
