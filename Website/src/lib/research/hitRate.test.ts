import { describe, expect, it } from "vitest";
import { hitRateTone } from "./hitRate";

describe("hitRateTone", () => {
  it("is green from 80%", () => {
    expect(hitRateTone(0.8)).toBe("good");
    expect(hitRateTone(9 / 10)).toBe("good");
  });

  it("is amber from 60% up to 80%", () => {
    expect(hitRateTone(0.6)).toBe("warn");
    expect(hitRateTone(7 / 10)).toBe("warn");
    expect(hitRateTone(0.79)).toBe("warn");
  });

  it("is red below 60%", () => {
    expect(hitRateTone(0.5)).toBe("bad");
    expect(hitRateTone(5 / 10)).toBe("bad");
    expect(hitRateTone(0)).toBe("bad");
  });
});
