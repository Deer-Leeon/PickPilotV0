import { describe, expect, it } from "vitest";
import { lineGame, mergePrices, moveTime, startedGames } from "./closingPrices";
import type { SavedGameLine } from "./fixtures/nba/realLines";

interface Row {
  game: string;
  price: number;
  live?: true;
}
const opening = (game: string, price: number): Row => ({ game, price });
const live = (game: string, price: number): Row => ({ game, price, live: true });
const merge = (saved: Row[], fresh: Row[], started: string[]) => mergePrices(saved, fresh, (row) => row.game, new Set(started));

describe("startedGames", () => {
  it("names a game that is under way, over or past its tip, and never a postponed one", () => {
    const now = Date.parse("2026-12-24T00:00:00Z");
    const row = (away: string, minutes: number, status: string) => ({ date: "2026-12-23", away, home: "NYK", status, startsAt: new Date(now + minutes * 60_000).toISOString() });
    const rows = [row("BOS", 5, "scheduled"), row("CHI", 0, "scheduled"), row("DET", 5, "live"), row("LAL", -200, "final"), row("MIA", -5, "postponed")];
    expect([...startedGames(rows, now)]).toEqual(["2026-12-23|CHI|NYK", "2026-12-23|DET|NYK", "2026-12-23|LAL|NYK"]);
  });
});

describe("mergePrices", () => {
  it("replaces a game that has not started and leaves the others", () => {
    expect(merge([live("a", 1), live("a", 2), live("b", 3)], [live("a", 4)], [])).toEqual([live("b", 3), live("a", 4)]);
  });

  it("ignores a price that arrives after tip", () => {
    expect(merge([live("a", 1)], [live("a", 2)], ["a"])).toEqual([live("a", 1)]);
    expect(merge([opening("a", 1)], [live("a", 2)], ["a"])).toEqual([opening("a", 1)]);
    expect(merge([], [live("a", 2)], ["a"])).toEqual([]);
  });

  it("never lets an opening price replace a live one after tip", () => {
    expect(merge([live("a", 1)], [opening("a", 2)], ["a"])).toEqual([live("a", 1)]);
  });

  it("takes an opening price for a started game that has nothing better", () => {
    expect(merge([], [opening("a", 2)], ["a"])).toEqual([opening("a", 2)]);
    expect(merge([opening("a", 1)], [opening("a", 2)], ["a"])).toEqual([opening("a", 2)]);
  });

  it("keeps a started game's pre-tip moneyline, and takes nothing from the in-play feed when none was saved", () => {
    const side = (price: number) => ({ line: null, price });
    const line = (away: number, home: number): SavedGameLine => ({
      id: "bkn-nyk",
      date: "2026-12-27",
      book: "FD",
      spread: { away: { line: 11.5, price: -115 }, home: { line: -11.5, price: -105 } },
      moneyline: { away: side(away), home: side(home) },
      total: { over: { line: 212.5, price: -112 }, under: { line: 212.5, price: -108 } },
      live: true,
    });
    const saved = line(350, -460);
    const inPlay = line(280, -360);
    const started = new Set([lineGame(saved)]);
    expect(mergePrices([saved], [inPlay], lineGame, started)).toEqual([saved]);
    expect(mergePrices([saved], [inPlay], lineGame, started)[0]?.moneyline).toEqual({ away: side(350), home: side(-460) });
    expect(mergePrices([], [inPlay], lineGame, started)).toEqual([]);
  });
});

describe("moveTime", () => {
  const startsAt = "2026-12-24T03:00:00.000Z";
  const tip = Date.parse(startsAt);
  const before = tip - 60_000;
  const after = tip + 60_000;

  it("is now before the start", () => {
    expect(moveTime(true, { status: "scheduled", startsAt }, before)).toBe(new Date(before).toISOString());
    expect(moveTime(false, { status: "scheduled", startsAt }, before)).toBe(new Date(before).toISOString());
  });

  it("dates a last price copied after the start at the tip", () => {
    expect(moveTime(true, { status: "final", startsAt }, after)).toBe(startsAt);
    expect(moveTime(true, { status: "scheduled", startsAt }, after)).toBe(startsAt);
  });

  it("is null for any other price once the game started", () => {
    expect(moveTime(false, { status: "live", startsAt }, before)).toBeNull();
    expect(moveTime(false, { status: "scheduled", startsAt }, after)).toBeNull();
  });
});
