import { describe, expect, it } from "vitest";
import { studioAccent, studioInk } from "./studioAccent";

function luminance(hex: string): number {
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

describe("studio accent", () => {
  it("uses each team's stored color", () => {
    expect(studioAccent({ abbr: "NYK", color: "#F58426" })).toBe("#F58426");
    expect(studioAccent({ abbr: "BOS", color: "#007A33" })).toBe("#007A33");
    expect(studioAccent({ abbr: "LAL", color: "#FDB927" })).toBe("#FDB927");
  });

  it("keeps a bright stored color and lifts a near-black one", () => {
    expect(studioAccent({ abbr: "DEN", color: "#FEC524" })).toBe("#FEC524");
    const bucks = studioAccent({ abbr: "MIL", color: "#00471B" });
    expect(bucks).not.toBe("#00471B");
    expect(luminance(bucks)).toBeGreaterThanOrEqual(0.08);
  });
});

describe("studio ink", () => {
  it("lightens a dark accent and keeps the hue", () => {
    expect(studioInk("#1D63DC")).toBe("#9CBBF2");
    expect(studioInk("#00A859")).toBe("#5CFFB2");
    expect(studioInk("#FDB927")).toBe("#FEDB90");
  });
});
