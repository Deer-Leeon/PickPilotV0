import { describe, expect, it } from "vitest";
import { decimalToAmerican, fairWinPercents, parlayDecimal } from "./parlay";

describe("studio parlay maths", () => {
  it("turns two -110 prices into one plus-money parlay", () => {
    const decimal = parlayDecimal([-110, -110]);
    expect(decimal).toBeCloseTo((100 / 110 + 1) ** 2, 5);
    expect(decimalToAmerican(decimal!)).toBe(264);
  });

  it("skips an unposted price and returns nothing when none remain", () => {
    expect(parlayDecimal([0, -110])).toBeCloseTo(100 / 110 + 1, 5);
    expect(parlayDecimal([0, 0])).toBeNull();
    expect(decimalToAmerican(1)).toBeNull();
  });

  it("splits the Knicks and Celtics moneylines into shares that add to 100", () => {
    expect(fairWinPercents(164, -192)).toEqual({ away: 37, home: 63 });
    expect(fairWinPercents(0, -192)).toBeNull();
    expect(fairWinPercents(164, 0)).toBeNull();
  });
});
