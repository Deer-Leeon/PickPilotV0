import { describe, expect, it } from "vitest";
import type { BookId } from "@/data/types";
import { pickPropBooks, PROP_BOOK_ORDER, savedPropBook } from "./propBooks";

type Offer = { prop: string; book?: BookId };
const pick = (...offers: Offer[]) => pickPropBooks(offers, (offer) => offer.prop).map((offer) => `${offer.prop} ${savedPropBook(offer)}`);

describe("pickPropBooks", () => {
  it("takes FanDuel, then DraftKings, whatever order the offers come in", () => {
    expect(pick({ prop: "PTS", book: "MGM" }, { prop: "PTS", book: "DK" }, { prop: "PTS", book: "FD" })).toEqual(["PTS FD"]);
    expect(pick({ prop: "PTS", book: "FD" }, { prop: "PTS", book: "DK" })).toEqual(["PTS FD"]);
    expect(pick({ prop: "PTS", book: "CZR" }, { prop: "PTS", book: "DK" })).toEqual(["PTS DK"]);
  });

  it("follows the whole order", () => {
    expect(PROP_BOOK_ORDER).toEqual(["FD", "DK", "MGM", "CZR", "FAN", "BR", "PRX", "BAL", "BW", "RB", "PP", "UD"]);
    PROP_BOOK_ORDER.forEach((book, at) => {
      expect(pick(...PROP_BOOK_ORDER.slice(at).reverse().map((each) => ({ prop: "PTS", book: each })))).toEqual([`PTS ${book}`]);
    });
  });

  it("keeps a prop only one book posts, and picks for each prop on its own", () => {
    expect(pick({ prop: "AST", book: "BW" }, { prop: "PTS", book: "RB" }, { prop: "PTS", book: "FAN" })).toEqual(["AST BW", "PTS FAN"]);
  });

  it("reads an offer without a book as FanDuel's, and puts an unlisted book last", () => {
    expect(pick({ prop: "PTS", book: "DK" }, { prop: "PTS" })).toEqual(["PTS FD"]);
    expect(pick({ prop: "PTS", book: "PIN" }, { prop: "PTS", book: "RB" })).toEqual(["PTS RB"]);
    expect(pick()).toEqual([]);
  });
});
