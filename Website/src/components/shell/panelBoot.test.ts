import { describe, expect, it } from "vitest";
import { panelViewOnBoot } from "./panelBoot";

describe("panelViewOnBoot", () => {
  it("opens Stand Outs when nothing is saved", () => {
    expect(panelViewOnBoot(null)).toBe("standOuts");
  });

  it("opens Stand Outs for a save from before that was the default", () => {
    expect(panelViewOnBoot({ version: 1, state: { view: null } })).toBe("standOuts");
    expect(panelViewOnBoot({ version: 0, state: { view: "standOuts" } })).toBe("standOuts");
  });

  it("keeps a slip that was already open, and a close made after the default changed", () => {
    expect(panelViewOnBoot({ version: 1, state: { view: "slip" } })).toBe("slip");
    expect(panelViewOnBoot({ version: 2, state: { view: null } })).toBeNull();
    expect(panelViewOnBoot({ version: 2, state: { view: "slip" } })).toBe("slip");
  });
});
