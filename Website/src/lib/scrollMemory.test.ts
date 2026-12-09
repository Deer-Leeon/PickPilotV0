import { describe, expect, it } from "vitest";
import { parseScrollStore, recalledScroll, rememberScroll, SCROLL_MEMORY_LIMIT, scrollKey } from "./scrollMemory";

describe("scroll memory", () => {
  it("recalls what it remembered, and nothing for a new page", () => {
    const store = rememberScroll({}, scrollKey("/nba/studio/leaders", "page"), 612.4);
    expect(recalledScroll(store, scrollKey("/nba/studio/leaders", "page"))).toBe(612);
    expect(recalledScroll(store, scrollKey("/nba/studio/leaders?window=season", "page"))).toBeNull();
  });

  it("keeps a page at the top as 0, not as missing", () => {
    expect(recalledScroll(rememberScroll({}, "a|page", 0), "a|page")).toBe(0);
  });

  it("moves a page to the newest end and forgets the oldest past the limit", () => {
    let store = {};
    for (let index = 0; index <= SCROLL_MEMORY_LIMIT; index += 1) store = rememberScroll(store, `p${index}|page`, index);
    expect(Object.keys(store)).toHaveLength(SCROLL_MEMORY_LIMIT);
    expect(recalledScroll(store, "p0|page")).toBeNull();
    store = rememberScroll(store, "p1|page", 99);
    expect(Object.keys(store).at(-1)).toBe("p1|page");
  });

  it("never stores a negative position", () => {
    expect(recalledScroll(rememberScroll({}, "a|page", -20), "a|page")).toBe(0);
  });

  it("reads broken storage as an empty memory", () => {
    expect(parseScrollStore(null)).toEqual({});
    expect(parseScrollStore("not json")).toEqual({});
    expect(parseScrollStore("[1,2]")).toEqual({});
    expect(parseScrollStore('{"a|page":120,"b|page":"x"}')).toEqual({ "a|page": 120 });
  });
});
