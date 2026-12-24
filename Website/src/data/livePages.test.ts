import { describe, expect, it } from "vitest";
import { keepLivePage } from "./livePages";

const dates = new Map([[10, "2026-12-20"], [11, "2026-12-23"]]);
const gameDate = (id: number) => dates.get(id) ?? null;

describe("keepLivePage", () => {
  it("keeps recent nights and pages with no date", () => {
    expect(keepLivePage("games:live:2026-12-20:0", "2026-12-22", gameDate)).toBe(true);
    expect(keepLivePage("injuries:0", "2026-12-22", gameDate)).toBe(true);
    expect(keepLivePage("props:live:11", "2026-12-22", gameDate)).toBe(true);
  });

  it("drops a night older than the window", () => {
    expect(keepLivePage("odds:live:2026-12-20:0", "2026-12-22", gameDate)).toBe(false);
    expect(keepLivePage("props:opening:10", "2026-12-22", gameDate)).toBe(false);
    expect(keepLivePage("lineups:refresh:10", "2026-12-22", gameDate)).toBe(false);
  });

  it("drops an opening prop page once the price from before tip is saved", () => {
    expect(keepLivePage("props:opening:11", "2026-12-22", gameDate, () => false)).toBe(false);
    expect(keepLivePage("props:live:11", "2026-12-22", gameDate, () => false)).toBe(true);
  });
});
