import { describe, expect, it } from "vitest";
import type { Game, MarketSide } from "@/data/types";
import { slateCell } from "./slateCell";

const side = (line: number | null, price: number, isBest = false): MarketSide => ({ line, price, book: "FD", isBest });

function game(overrides: Partial<Game["markets"]> = {}): Game {
  return {
    markets: {
      spread: { away: side(4.5, -108, true), home: side(-4.5, -112) },
      moneyline: { away: side(null, 164, true), home: side(null, -192) },
      total: { over: side(224.5, -110), under: side(224.5, -105, true) },
      ...overrides,
    },
  } as Game;
}

describe("slate cell", () => {
  it("signs the spread and keeps the book and best flag from the data", () => {
    expect(slateCell(game(), "spread", "away")).toEqual({ line: "+4.5", price: -108, book: "FD", isBest: true });
    expect(slateCell(game(), "spread", "home")).toEqual({ line: "-4.5", price: -112, book: "FD", isBest: false });
  });

  it("gives a moneyline no line: the price is the figure", () => {
    expect(slateCell(game(), "moneyline", "away")).toEqual({ line: null, price: 164, book: "FD", isBest: true });
  });

  it("prefixes totals with O and U", () => {
    expect(slateCell(game(), "total", "over")?.line).toBe("O 224.5");
    expect(slateCell(game(), "total", "under")?.line).toBe("U 224.5");
  });

  it("leaves a side with no line or no price empty rather than zero", () => {
    expect(slateCell(game({ spread: { away: side(null, -110), home: side(-4.5, -110) } }), "spread", "away")).toBeNull();
    expect(slateCell(game({ total: { over: side(224.5, 0), under: side(224.5, -110) } }), "total", "over")).toBeNull();
    expect(slateCell(game({ moneyline: { away: side(null, 0), home: side(null, -192) } }), "moneyline", "away")).toBeNull();
  });

  it("refuses a side that does not belong to the market", () => {
    expect(slateCell(game(), "total", "away")).toBeNull();
    expect(slateCell(game(), "spread", "over")).toBeNull();
  });
});
