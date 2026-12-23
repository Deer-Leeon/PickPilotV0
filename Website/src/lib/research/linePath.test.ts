import { describe, expect, it } from "vitest";
import type { Game, GameMarkets, MarketSide } from "@/data/types";
import { linePath } from "./linePath";

const side = (line: number | null, price: number, book: MarketSide["book"] = "FD"): MarketSide => ({ line, price, book, isBest: false });

function markets(partial: {
  book?: MarketSide["book"];
  spreadAway?: number;
  spreadAwayPrice?: number;
  moneyAway?: number;
  moneyHome?: number;
  total?: number;
}): GameMarkets {
  const book = partial.book ?? "FD";
  const spreadAway = partial.spreadAway ?? 8.5;
  const spreadAwayPrice = partial.spreadAwayPrice ?? -106;
  const total = partial.total ?? 221.5;
  return {
    spread: { away: side(spreadAway, spreadAwayPrice, book), home: side(-spreadAway, -105, book) },
    moneyline: { away: side(null, partial.moneyAway ?? 285, book), home: side(null, partial.moneyHome ?? -355, book) },
    total: { over: side(total, -110, book), under: side(total, -110, book) },
  };
}

function game(partial: Partial<Pick<Game, "markets" | "openMarkets" | "lineFeed" | "lineLive" | "status">>): Pick<Game, "markets" | "openMarkets" | "lineFeed" | "lineLive" | "status"> {
  return { status: "scheduled", markets: null, openMarkets: null, ...partial };
}

describe("linePath", () => {
  it("puts the open under each price when the juice moved and the line did not", () => {
    const path = linePath(
      game({
        lineFeed: "odds",
        openMarkets: markets({}),
        markets: markets({ spreadAwayPrice: -115, moneyAway: 260, total: 222.5 }),
      }),
    );
    expect(path.note).toBeNull();
    expect(path.captions?.spread.away).toBe("Open +8.5 -106");
    expect(path.captions?.spread.home).toBe("Open -8.5");
    expect(path.captions?.moneyline.away).toBe("Open +285");
    expect(path.captions?.moneyline.home).toBe("Open -355");
    expect(path.captions?.total.over).toBe("Open o221.5");
    expect(path.captions?.total.under).toBe("Open u221.5");
  });

  it("names the opening spread when the line itself moved", () => {
    const path = linePath(
      game({
        lineFeed: "odds",
        openMarkets: markets({ spreadAway: 8.5 }),
        markets: markets({ spreadAway: 7.5, spreadAwayPrice: -110 }),
      }),
    );
    expect(path.captions?.spread.away).toBe("Open +8.5");
    expect(path.captions?.spread.home).toBe("Open -8.5");
  });

  it("still names the open when the price is unchanged", () => {
    const path = linePath(game({ lineFeed: "odds", openMarkets: markets({}), markets: markets({}) }));
    expect(path.captions?.spread.away).toBe("Open +8.5");
    expect(path.captions?.moneyline.away).toBe("Open +285");
    expect(path.captions?.total.over).toBe("Open o221.5");
    expect(path.note).toBeNull();
  });

  it("names a BallDontLie price by what is known about it", () => {
    const saved = markets({});
    const note = (more: Partial<Pick<Game, "lineLive" | "status">>) => linePath(game({ lineFeed: "bdl", openMarkets: saved, markets: saved, ...more }));
    expect(note({ lineLive: true })).toEqual({ captions: null, note: "Latest line" });
    expect(note({ lineLive: true, status: "live" }).note).toBe("Last line before tip");
    expect(note({ lineLive: true, status: "final" }).note).toBe("Last line before tip");
    expect(note({}).note).toBe("Saved line");
    expect(note({ status: "final" }).note).toBe("Saved line");
  });

  it("does not call a current price the open", () => {
    expect(linePath(game({ lineFeed: "odds", lineLive: true, openMarkets: markets({}), markets: markets({}) })).captions).toBeNull();
  });

  it("says only the latest was saved when there is no open", () => {
    const path = linePath(game({ lineFeed: "odds", openMarkets: null, markets: markets({}) }));
    expect(path.captions).toBeNull();
    expect(path.note).toBe("Only the latest line was saved");
  });

  it("does not compare two books", () => {
    const path = linePath(game({ lineFeed: "odds", openMarkets: markets({ book: "DK" }), markets: markets({ book: "FD" }) }));
    expect(path.captions).toBeNull();
    expect(path.note).toBe("Only the latest line was saved");
  });

  it("leaves a missing price out and never writes 0", () => {
    const open = markets({});
    open.spread.away.price = 0;
    open.moneyline.home.price = 0;
    const path = linePath(game({ lineFeed: "odds", openMarkets: open, markets: markets({ spreadAwayPrice: -115 }) }));
    expect(path.captions?.spread.away).toBeNull();
    expect(path.captions?.moneyline.home).toBeNull();
    expect(path.captions?.moneyline.away).toBe("Open +285");
    expect(JSON.stringify(path)).not.toContain(" 0");
    expect(JSON.stringify(path)).not.toContain("+0");
  });

  it("draws nothing when no line was saved", () => {
    expect(linePath(game({}))).toEqual({ captions: null, note: null });
  });
});
