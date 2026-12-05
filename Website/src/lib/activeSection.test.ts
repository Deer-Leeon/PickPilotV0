import { describe, expect, it } from "vitest";
import { activeSection } from "./activeSection";

const at = (...tops: number[]) => tops.map((top, index) => ({ id: `s${index}`, top }));

describe("activeSection", () => {
  it("is the first section at the top of the page", () => {
    expect(activeSection(at(0, 600, 1200), 100, false)).toBe("s0");
  });

  it("is the last section whose top has reached the reading line", () => {
    expect(activeSection(at(-700, -100, 80, 900), 100, false)).toBe("s2");
  });

  it("waits until a section's top reaches the line", () => {
    expect(activeSection(at(-700, 101), 100, false)).toBe("s0");
  });

  it("counts the first section even when it sits below the line", () => {
    expect(activeSection(at(240, 900), 100, false)).toBe("s0");
  });

  it("is the last section at the end once that section has neared the reading line", () => {
    expect(activeSection(at(-900, -400, 40), 100, true)).toBe("s2");
  });

  it("keeps the section at the reading line when the last one is still well below it", () => {
    expect(activeSection(at(-900, -40, 400), 100, true)).toBe("s1");
  });

  it("is nothing when there are no sections", () => {
    expect(activeSection([], 100, false)).toBeNull();
  });
});
