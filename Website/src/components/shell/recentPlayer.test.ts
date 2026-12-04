import { describe, expect, it } from "vitest";
import { recentPlayerFor } from "./recentPlayer";

const hart = { id: "josh-hart", gameId: "nyk-bos", date: "2026-11-13" };

describe("recentPlayerFor", () => {
  it("returns to the last player on the same night", () => {
    expect(recentPlayerFor(hart, { date: "2026-11-13" })).toBe("josh-hart");
  });

  it("forgets them on another night or with no player saved", () => {
    expect(recentPlayerFor(hart, { date: "2026-11-14" })).toBeUndefined();
    expect(recentPlayerFor(null, { date: "2026-11-13" })).toBeUndefined();
  });

  it("keeps them only in their own game when a game is in view", () => {
    expect(recentPlayerFor(hart, { date: "2026-11-13", gameId: "nyk-bos" })).toBe("josh-hart");
    expect(recentPlayerFor(hart, { date: "2026-11-13", gameId: "lal-mem" })).toBeUndefined();
  });
});
