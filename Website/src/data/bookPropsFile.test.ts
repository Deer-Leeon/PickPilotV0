import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ungroupBookProps } from "./bookProps";
import { readBookProps, saveBookProps } from "./bookPropsFile";
import { propGame } from "./closingPrices";
import type { SavedProp } from "./fixtures/nba/realGoatFeeds";

const offer: SavedProp = { vendorGameId: 11, date: "2026-12-30", away: "BOS", home: "CHI", playerId: 7, stat: "PTS", line: 24.5, over: -110, under: -110, live: true };
const other: SavedProp = { ...offer, book: "DK", line: 23.5, over: -120, under: 100 };
const open = new Set<string>();
const started = new Set([propGame(offer)]);

describe("every book's saved props", () => {
  let dir: string;
  beforeEach(() => {
    dir = join(mkdtempSync(join(tmpdir(), "book-props-")), "prop-books");
  });
  afterEach(() => rmSync(join(dir, ".."), { recursive: true, force: true }));

  it("keeps each book's line and prices, one file a night", () => {
    expect(readBookProps(offer.date, dir)).toEqual([]);
    saveBookProps([offer, other, { ...offer, vendorGameId: 12, date: "2026-12-31" }], open, dir);
    expect(readdirSync(dir).sort()).toEqual(["2026-12-30.json", "2026-12-31.json"]);
    expect(ungroupBookProps(readBookProps(offer.date, dir))).toEqual([{ ...offer, book: "FD" }, other]);
  });

  it("replaces one game's offers and leaves the others", () => {
    const next: SavedProp = { ...other, vendorGameId: 9, away: "NYK", home: "UTA" };
    saveBookProps([offer, other, next], open, dir);
    saveBookProps([{ ...other, line: 25.5 }], open, dir);
    expect(readBookProps(offer.date, dir).map((game) => [game.vendorGameId, game.offers])).toEqual([
      [9, [["DK", 7, "PTS", 23.5, -120, 100]]],
      [11, [["DK", 7, "PTS", 25.5, -120, 100]]],
    ]);
  });

  it("keeps a started game's last offers before tip", () => {
    const opening: SavedProp = { ...other, line: 20.5 };
    delete opening.live;
    saveBookProps([other], started, dir);
    expect(readBookProps(offer.date, dir)).toEqual([]);
    saveBookProps([other], open, dir);
    saveBookProps([opening], started, dir);
    expect(ungroupBookProps(readBookProps(offer.date, dir))).toEqual([other]);
  });
});
