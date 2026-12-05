import { describe, expect, it } from "vitest";
import { atsLabel, halfLabel, overLabel } from "./matchupSignals";

const trend = (wins: number, losses: number, label: string) => ({ wins, losses, label });

describe("betting trend labels", () => {
  it("prints the stored record and its hit rate", () => {
    expect(atsLabel("NYK", trend(8, 3, "ATS"))).toBe("NYK ATS: 8-3 (73%)");
    expect(atsLabel("BOS", trend(5, 7, "ATS"))).toBe("BOS ATS: 5-7 (42%)");
    expect(overLabel(trend(7, 5, "O/U"))).toBe("Game O/U: 7-5 Over (58%)");
    expect(halfLabel("BOS", trend(9, 3, "1H ATS"))).toBe("BOS 1H ATS: 9-3 (75%)");
    expect(atsLabel("NYK", trend(0, 0, "ATS"))).toBeNull();
  });
});
