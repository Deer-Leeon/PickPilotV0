import { describe, expect, it } from "vitest";
import { ZONE_SHADE_ALPHA, zoneShade } from "./zoneShade";

describe("zoneShade", () => {
  it("steps from orange through yellow to green", () => {
    expect(zoneShade(1).step).toBe("orange");
    expect(zoneShade(11).step).toBe("orange");
    expect(zoneShade(12).step).toBe("amber");
    expect(zoneShade(15).step).toBe("amber");
    expect(zoneShade(16).step).toBe("yellow");
    expect(zoneShade(19).step).toBe("yellow");
    expect(zoneShade(20).step).toBe("green");
    expect(zoneShade(30).step).toBe("green");
  });

  it("uses one fill strength and never red", () => {
    const shades = [1, 12, 16, 20].map((rank) => zoneShade(rank));
    expect(ZONE_SHADE_ALPHA).toBeGreaterThan(0);
    for (const shade of shades) {
      expect(shade.fill).not.toMatch(/^#(ef4444|f87171|fb7185)/i);
      expect(shade.text).not.toMatch(/^#(ef4444|f87171|fb7185)/i);
    }
    expect(new Set(shades.map((shade) => shade.fill)).size).toBe(4);
  });
});