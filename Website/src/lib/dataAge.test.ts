import { describe, expect, it } from "vitest";
import type { DataChecks } from "@/data/dataChecks";
import { dataAge, type AgedGame, type AgeKind } from "./dataAge";

const NOW = Date.parse("2026-12-23T21:00:00Z");
const before = (minutes: number) => NOW / 1000 - minutes * 60;
const game = (id: string, over: Partial<AgedGame> = {}): AgedGame => ({
  id, date: "2026-12-23", startsAt: "2026-12-24T00:00:00Z", status: "scheduled", markets: {} as AgedGame["markets"], ...over,
});
const checks: DataChecks = {
  injuries: before(12),
  nights: {
    "2026-12-23": { "cha-orl": { odds: before(4.9), props: before(0.5) }, "det-atl": { odds: before(18), props: before(9) }, "bos-nyk": {} },
    "2026-12-25": { "lal-gsw": { odds: before(40) } },
  },
};
const age = (games: AgedGame[], kind: AgeKind = "odds", over: Partial<Parameters<typeof dataAge>[0]> = {}) => dataAge({ kind, games, checks, now: NOW, ...over });

describe("dataAge", () => {
  it("says how long ago a price was confirmed", () => {
    expect(age([game("cha-orl")])).toEqual({ text: "Checked 4 min ago", warn: false });
    expect(age([game("cha-orl")], "props")).toEqual({ text: "Checked just now", warn: false });
    expect(age([game("det-atl")], "props", { subject: "Props" })?.text).toBe("Props checked 9 min ago");
  });

  it("warns once the oldest price in view is 15 minutes old", () => {
    expect(age([game("cha-orl"), game("det-atl")])).toEqual({ text: "Not confirmed for 18 min. Check your sportsbook.", warn: true });
    expect(age([game("cha-orl")], "odds", { now: NOW + 10 * 60_000 })?.warn).toBe(false);
    expect(age([game("cha-orl")], "odds", { now: NOW + 10.2 * 60_000 })?.warn).toBe(true);
    expect(age([game("det-atl")], "props", { now: NOW + 130 * 60_000, subject: "Props" })?.text).toBe("Props not confirmed for 2 hr. Check your sportsbook.");
  });

  it("gives the injury list and the next night longer", () => {
    expect(age([game("cha-orl")], "injuries")).toEqual({ text: "Checked 12 min ago", warn: false });
    expect(age([game("cha-orl")], "injuries", { now: NOW + 18 * 60_000 })?.text).toBe("Not confirmed for 30 min. Check the latest injury news.");
    const next = game("lal-gsw", { date: "2026-12-25", startsAt: "2026-12-25T22:00:00Z" });
    expect(age([next])).toEqual({ text: "Checked 40 min ago", warn: false });
    expect(age([next], "odds", { now: NOW + 50 * 60_000 })?.warn).toBe(true);
  });

  it("never turns a missing time into an age", () => {
    const unknown = { text: "Check time not known", warn: true };
    expect(age([game("bos-nyk")])).toEqual(unknown);
    expect(age([game("cha-orl"), game("bos-nyk")])).toEqual(unknown);
    expect(age([game("cha-orl")], "odds", { checks: null })).toEqual(unknown);
    expect(age([game("cha-orl")], "injuries", { checks: { nights: {} } })).toEqual(unknown);
  });

  it("has no age for a started game or a game without a price", () => {
    expect(age([game("cha-orl", { status: "live" })])).toBeNull();
    expect(age([game("cha-orl", { startsAt: "2026-12-23T20:59:00Z" })])).toBeNull();
    expect(age([game("cha-orl", { markets: null })])).toBeNull();
    expect(age([game("cha-orl"), game("det-atl", { status: "live" })])?.text).toBe("Checked 4 min ago");
    expect(age([])).toBeNull();
  });

  it("says so for nights that are not followed", () => {
    expect(age([game("mia-chi", { date: "2026-12-26", startsAt: "2026-12-27T00:00:00Z" })])).toEqual({ text: "Later nights are checked less often", warn: false });
  });
});
