import { describe, expect, it } from "vitest";
import { PROP_BOOK_ORDER } from "../lib/research/propBooks";
import { BOOKS } from "./fixtures/nba/league";
import { BOOK_ROW_ID, propBookRowId, sportsbookRows } from "./sportsbookRows";

describe("sportsbook rows", () => {
  it("keeps the first five ids and gives every book its own", () => {
    expect(BOOK_ROW_ID).toMatchObject({ FD: 1, DK: 2, MGM: 3, CZR: 4, PIN: 5 });
    const rows = sportsbookRows();
    expect(rows.map((row) => row.code)).toEqual([...BOOKS]);
    expect(new Set(rows.map((row) => row.id)).size).toBe(BOOKS.length);
  });

  it("has a row for every book a prop can come from", () => {
    for (const book of PROP_BOOK_ORDER) expect(propBookRowId({ book })).toBe(BOOK_ROW_ID[book]);
    expect(propBookRowId({})).toBe(1);
  });
});
