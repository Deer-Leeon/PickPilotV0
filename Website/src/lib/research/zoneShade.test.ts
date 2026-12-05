import { describe, expect, it } from "vitest";
import { ZONE_SHADE_ALPHA, zoneShade } from "./zoneShade";

describe("zoneShade", () => {
  it("steps from red through yellow to green", () => {
    expect(zoneShade(1).step).toBe("red");
    expect(zoneShade(11).step).toBe("red");
    expect(zoneShade(12).step).toBe("orange");
    expect(zoneShade(15).step).toBe("orange");
    expect(zoneShade(16).step).toBe("yellow");
    expect(zoneShade(19).step).toBe("yellow");
    expect(zoneShade(20).step).toBe("green");
    expect(zoneShade(30).step).toBe("green");
  });

  it("uses the four shot-zone colours at full strength", () => {
    expect(ZONE_SHADE_ALPHA).toBe(1);
    expect(zoneShade(1).fill).toBe("#EE4445");
    expect(zoneShade(12).fill).toBe("#ED8936");
    expect(zoneShade(16).fill).toBe("#F3C420");
    expect(zoneShade(20).fill).toBe("#B0BB59");
    expect(new Set([1, 12, 16, 20].map((rank) => zoneShade(rank).fill)).size).toBe(4);
  });
});
