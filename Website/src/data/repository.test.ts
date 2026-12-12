import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { BOOKS, NBA } from "./fixtures/nba/league";
import { getLeague, getLeagues, getSportsbooks } from "./repository";

describe("league", () => {
  it("lists the NBA once, and looks it up by id", async () => {
    const leagues = await getLeagues();
    expect(leagues).toEqual([NBA]);
    expect(await getLeague("nba")).toEqual(NBA);
    expect(await getLeague("nfl")).toBeNull();
  });

  it("names every book once, with a readable tile", async () => {
    const books = await getSportsbooks("nba");
    expect(books.map((book) => book.id).sort()).toEqual([...BOOKS].sort());
    for (const book of books) expect(contrastRatio(book.color, book.onColor), book.id).toBeGreaterThanOrEqual(4.5);
    expect(await getSportsbooks("nfl")).toEqual([]);
  });
});
