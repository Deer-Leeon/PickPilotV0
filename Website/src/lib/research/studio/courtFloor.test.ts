import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { homeFloor } from "./courtFloor";

const LINE = "#F8FAFC";

describe("homeFloor", () => {
  it("keeps a dark club colour that white lines already read on", () => {
    expect(homeFloor("#007A33")).toBe("#007A33");
    expect(contrastRatio("#007A33", LINE)).toBeGreaterThanOrEqual(3);
  });

  it("darkens a pale colour until white lines meet the contrast bar", () => {
    const floor = homeFloor("#F5E6A8");
    expect(floor).not.toBe("#F5E6A8");
    expect(contrastRatio(floor, LINE)).toBeGreaterThanOrEqual(3);
  });
});
