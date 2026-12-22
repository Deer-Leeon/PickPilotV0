import { describe, expect, it } from "vitest";
import type { GameTeam, Team } from "@/data/types";
import { mockupOddsFromQuotes, postedOddsPrice, type MockupLineQuote } from "./mockupOdds";

const bulls: Team = {
  id: "chi",
  leagueId: "nba",
  abbr: "CHI",
  city: "Chicago",
  nickname: "Bulls",
  fullName: "Chicago Bulls",
  color: "#CE1141",
  logoKey: null,
  venue: null,
};

const magic: Team = {
  id: "orl",
  leagueId: "nba",
  abbr: "ORL",
  city: "Orlando",
  nickname: "Magic",
  fullName: "Orlando Magic",
  color: "#0077C0",
  logoKey: null,
  venue: null,
};

const away: GameTeam = { team: bulls, record: { wins: 9, losses: 14 }, score: null };
const home: GameTeam = { team: magic, record: { wins: 15, losses: 8 }, score: null };

function quote(partial: {
  book?: MockupLineQuote["book"];
  spreadAway?: number;
  spreadAwayPrice?: number;
  moneyAway?: number;
  moneyHome?: number;
  total?: number;
  totalPrice?: number;
}): MockupLineQuote {
  const spreadAway = partial.spreadAway ?? 8.5;
  const spreadAwayPrice = partial.spreadAwayPrice ?? -115;
  const moneyAway = partial.moneyAway ?? 260;
  const moneyHome = partial.moneyHome ?? -320;
  const total = partial.total ?? 222.5;
  const totalPrice = partial.totalPrice ?? -105;
  return {
    book: partial.book ?? "FD",
    spread: {
      away: { line: spreadAway, price: spreadAwayPrice },
      home: { line: -spreadAway, price: -105 },
    },
    moneyline: {
      away: { line: null, price: moneyAway },
      home: { line: null, price: moneyHome },
    },
    total: {
      over: { line: total, price: totalPrice },
      under: { line: total, price: -115 },
    },
  };
}

describe("postedOddsPrice", () => {
  it("keeps a posted price and leaves 0 out", () => {
    expect(postedOddsPrice(-110)).toBe(-110);
    expect(postedOddsPrice(0)).toBeNull();
    expect(postedOddsPrice(null)).toBeNull();
  });
});

describe("mockupOddsFromQuotes", () => {
  it("shows the latest prices and the open-to-latest path when a market moved", () => {
    const row = mockupOddsFromQuotes("p1", away, home, "CHI", "2026-12-10", quote({}), quote({ spreadAwayPrice: -105, moneyAway: 250, total: 223.5 }));
    expect(row.away?.spread).toEqual({ line: "+8.5", price: "-105" });
    expect(row.home?.moneyline).toEqual({ price: "-320" });
    expect(row.path?.spread).toEqual({ open: "+8.5 -115", latest: "+8.5 -105", unchanged: false });
    expect(row.path?.moneyline).toEqual({ open: "+260 / -320", latest: "+250 / -320", unchanged: false });
    expect(row.path?.total).toEqual({ open: "O 222.5", latest: "O 223.5", unchanged: false });
    expect(row.oneSave).toBe(false);
    expect(row.side).toBe("away");
    expect(row.away?.record).toEqual({ wins: 9, losses: 14 });
    expect(row.home?.record).toEqual({ wins: 15, losses: 8 });
  });

  it("marks a market unchanged when open and latest match", () => {
    const row = mockupOddsFromQuotes("p1", away, home, "ORL", "2026-12-10", quote({}), quote({}));
    expect(row.path?.spread?.unchanged).toBe(true);
    expect(row.path?.moneyline?.unchanged).toBe(true);
    expect(row.path?.total?.unchanged).toBe(true);
    expect(row.oneSave).toBe(false);
    expect(row.side).toBe("home");
  });

  it("shows the one saved line and does not call it unchanged", () => {
    const latestOnly = mockupOddsFromQuotes("p1", away, home, "CHI", "2026-12-13", null, quote({}));
    expect(latestOnly.away?.spread).toEqual({ line: "+8.5", price: "-115" });
    expect(latestOnly.path).toBeNull();
    expect(latestOnly.oneSave).toBe(true);

    const openOnly = mockupOddsFromQuotes("p1", away, home, "CHI", "2026-12-09", quote({}), null);
    expect(openOnly.away?.total).toEqual({ line: "O 222.5", price: "-105" });
    expect(openOnly.path).toBeNull();
    expect(openOnly.oneSave).toBe(true);
  });

  it("does not draw a path across two books", () => {
    const row = mockupOddsFromQuotes("p1", away, home, "CHI", "2026-12-10", quote({ book: "DK" }), quote({ book: "FD" }));
    expect(row.path).toBeNull();
    expect(row.oneSave).toBe(true);
    expect(row.away?.moneyline).toEqual({ price: "+260" });
  });

  it("leaves a missing price out and never writes 0", () => {
    const broken = quote({});
    broken.spread.away.price = 0;
    broken.moneyline.home.price = 0;
    const row = mockupOddsFromQuotes("p1", away, home, "CHI", "2026-12-10", null, broken);
    expect(row.away?.spread).toBeNull();
    expect(row.home?.moneyline).toBeNull();
    expect(row.away?.moneyline).toEqual({ price: "+260" });
    expect(JSON.stringify(row)).not.toContain('"+0"');
    expect(JSON.stringify(row)).not.toContain('"-0"');
  });

  it("keeps the game and leaves prices empty when neither save exists", () => {
    const row = mockupOddsFromQuotes("p1", away, home, "CHI", "2026-12-10", null, null);
    expect(row.away).toBeNull();
    expect(row.home).toBeNull();
    expect(row.path).toBeNull();
    expect(row.oneSave).toBe(false);
    expect(row.matchup).toBe("CHI @ ORL");
  });
});
