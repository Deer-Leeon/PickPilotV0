import { describe, expect, it } from "vitest";
import { confirmGames, keepNights, newestChecks, NO_CHECKS, oldestCheck, readChecks } from "./dataChecks";

const DATE = "2026-12-23";

describe("dataChecks", () => {
  it("moves only the games a check contained", () => {
    const first = confirmGames(NO_CHECKS, DATE, ["cha-orl", "cle-was"], "odds", 100);
    const next = confirmGames(first, DATE, ["cha-orl"], "odds", 200);
    expect(next.nights[DATE]).toEqual({ "cha-orl": { odds: 200 }, "cle-was": { odds: 100 } });
    expect(confirmGames(next, DATE, ["cha-orl"], "props", 150).nights[DATE]?.["cha-orl"]).toEqual({ odds: 200, props: 150 });
    expect(oldestCheck(next, DATE, ["cha-orl", "cle-was", "det-atl"], "odds")).toBe(100);
    expect(oldestCheck(next, DATE, ["cha-orl"], "props")).toBeNull();
  });

  it("keeps the nights asked for, even with nothing confirmed", () => {
    const checks = confirmGames(NO_CHECKS, "2026-12-22", ["a-b"], "odds", 1);
    expect(keepNights(checks, [DATE])).toEqual({ nights: { [DATE]: {} } });
  });

  it("never takes a time back", () => {
    const held = { injuries: 50, nights: { [DATE]: { "cha-orl": { odds: 200, props: 90 } } } };
    const older = { injuries: 60, nights: { [DATE]: { "cha-orl": { odds: 100 }, "cle-was": { odds: 10 } } } };
    expect(newestChecks(held, older)).toEqual({ injuries: 60, nights: { [DATE]: { "cha-orl": { odds: 200, props: 90 }, "cle-was": { odds: 10 } } } });
    expect(newestChecks(null, older)).toBe(older);
    expect(newestChecks(held, null)).toBe(held);
  });

  it("drops what it cannot read, and never makes a time up", () => {
    expect(readChecks(null)).toBeNull();
    expect(readChecks({ injuries: 5 })).toBeNull();
    expect(readChecks({ injuries: "5", nights: { [DATE]: { "cha-orl": { odds: 0, props: 7 }, "cle-was": null } } })).toEqual({ nights: { [DATE]: { "cha-orl": { props: 7 }, "cle-was": {} } } });
  });
});
