import { describe, expect, it } from "vitest";
import { dateMenuLeadIndex } from "./ChoiceList";

describe("dateMenuLeadIndex", () => {
  it("puts the current slate night in the third row", () => {
    expect(dateMenuLeadIndex(20)).toBe(18);
    expect(dateMenuLeadIndex(2)).toBe(0);
    expect(dateMenuLeadIndex(1)).toBe(0);
    expect(dateMenuLeadIndex(0)).toBe(0);
    expect(dateMenuLeadIndex(-1)).toBe(0);
  });
});
