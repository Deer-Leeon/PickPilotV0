import { describe, expect, it } from "vitest";
import type { Game } from "@/data/types";
import { venueLine } from "./venueLine";

function game(away: string, home: string): Game {
  return {
    venue: { name: "TD Garden", city: "Boston, MA" },
    away: { team: { abbr: away } },
    home: { team: { abbr: home } },
    startsAt: "2026-11-14T00:30:00Z",
  } as Game;
}

describe("venue line", () => {
  it("joins the venue with the computed miles and the time-zone shift", () => {
    expect(venueLine(game("NYK", "BOS"))).toMatch(/^TD Garden · Boston, MA · \d[\d,]* mi · Same TZ$/);
  });

  it("keeps the venue when a team has no arena", () => {
    expect(venueLine(game("ZZZ", "BOS"))).toBe("TD Garden · Boston, MA");
  });
});
