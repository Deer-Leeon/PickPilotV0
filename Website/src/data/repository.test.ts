import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { CBB } from "./fixtures/cbb/league";
import { BOOKS, NBA } from "./fixtures/nba/league";
import { getLeague, getLeagues, getPlayerNightView, getSportsbooks } from "./repository";

describe("league", () => {
  it("lists the NBA and college basketball, and looks each up by id", async () => {
    const leagues = await getLeagues();
    expect(leagues).toEqual([NBA, CBB]);
    expect(await getLeague("nba")).toEqual(NBA);
    expect(await getLeague("cbb")).toEqual(CBB);
    expect(await getLeague("nfl")).toBeNull();
  });

  it("leaves a college Players night empty", async () => {
    expect(await getPlayerNightView("cbb", "", null)).toEqual({ games: [], matchups: [], rows: [], version: "saved", research: [] });
  });

  it("names every book once, with a readable tile", async () => {
    const books = await getSportsbooks("nba");
    expect(books.map((book) => book.id).sort()).toEqual([...BOOKS].sort());
    for (const book of books) expect(contrastRatio(book.color, book.onColor), book.id).toBeGreaterThanOrEqual(4.5);
    expect(await getSportsbooks("nfl")).toEqual([]);
  });
});
