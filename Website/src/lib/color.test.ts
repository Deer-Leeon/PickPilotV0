import { describe, expect, it } from "vitest";
import { contrastRatio, liftForContrast, relativeLuminance } from "@/lib/color";

describe("relativeLuminance", () => {
  it("runs from black to white", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
  });
});

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
    expect(contrastRatio("#123456", "#123456")).toBe(1);
  });

  it("does not depend on the order of the colours", () => {
    expect(contrastRatio("#F58426", "#20242B")).toBe(contrastRatio("#20242B", "#F58426"));
  });
});

describe("liftForContrast", () => {
  const card = "#20242B";

  it("keeps a colour that already stands out", () => {
    expect(liftForContrast("#F58426", card, 3)).toBe("#F58426");
    expect(liftForContrast("#FDB927", card, 3)).toBe("#FDB927");
  });

  it("lifts a near-black colour until it reaches the ratio", () => {
    const bucks = liftForContrast("#00471B", card, 3);
    expect(bucks).not.toBe("#00471B");
    expect(contrastRatio(bucks, card)).toBeGreaterThanOrEqual(3);
  });

  it("brightens a dark wine toward red, not pink", () => {
    const cavs = liftForContrast("#860038", card, 3);
    const [red, green, blue] = [0, 2, 4].map((index) => parseInt(cavs.slice(1 + index, 3 + index), 16));
    expect(contrastRatio(cavs, card)).toBeGreaterThanOrEqual(3);
    expect(green).toBeLessThan(40);
    expect(red).toBeGreaterThan(blue + 80);
  });
});
