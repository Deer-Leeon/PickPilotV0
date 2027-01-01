import { describe, expect, it } from "vitest";
import type { PlayerResearch } from "@/data/types";
import { mergePlayerResearch, nightIsCurrent, researchOf, type PlayerNight } from "./playerNightStore";

const night = { date: "2026-12-11", today: "2026-12-11" } as PlayerNight;

describe("nightIsCurrent", () => {
  it("treats a missing date and today's date as the night on screen", () => {
    expect(nightIsCurrent(night, null)).toBe(true);
    expect(nightIsCurrent(night, "2026-12-11")).toBe(true);
    expect(nightIsCurrent(night, "2026-12-08")).toBe(false);
  });

  it("keeps an older night only while the address still names it", () => {
    const older = { ...night, date: "2026-12-08" };
    expect(nightIsCurrent(older, "2026-12-08")).toBe(true);
    expect(nightIsCurrent(older, null)).toBe(false);
    expect(nightIsCurrent(older, "2026-12-11")).toBe(false);
  });
});

function research(id: string): PlayerResearch {
  return { player: { id } } as PlayerResearch;
}

describe("mergePlayerResearch", () => {
  const bailey = research("airious-bailey");
  const held = { "airious-bailey": bailey };

  it("keeps the research already on the page and adds the rest", () => {
    const harden = research("james-harden");
    const merged = mergePlayerResearch(held, [research("airious-bailey"), harden]);
    expect(merged["airious-bailey"]).toBe(bailey);
    expect(merged["james-harden"]).toBe(harden);
  });

  it("returns the same object when nothing is new", () => {
    expect(mergePlayerResearch(held, [research("airious-bailey")])).toBe(held);
    expect(mergePlayerResearch(held, [])).toBe(held);
  });
});

describe("researchOf", () => {
  it("gives the named players who are held and leaves the rest", () => {
    const bailey = research("airious-bailey");
    const all = { "airious-bailey": bailey, "james-harden": research("james-harden") };
    expect(researchOf(all, ["airious-bailey", "derrick-white"])).toEqual([bailey]);
    expect(researchOf(all, [])).toEqual([]);
  });
});
