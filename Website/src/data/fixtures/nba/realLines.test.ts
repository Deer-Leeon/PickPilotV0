import { describe, expect, it } from "vitest";
import { buildRealGames, type RealScheduleRow } from "./realSchedule";
import { marketsFromBookmaker, savedLinesFromEvents, slateDate, type OddsBookmaker, type OddsEvent } from "./realLines";
import { NBA_TEAMS } from "./teams";

const NOW = new Date("2026-12-09T18:00:00.000Z");

const FUTURE: RealScheduleRow = {
  date: "2026-12-10",
  startsAt: "2026-12-11T00:00:00.000Z",
  status: "scheduled",
  away: "CHI",
  home: "ORL",
  awayScore: null,
  homeScore: null,
};

const FINAL: RealScheduleRow = {
  date: "2026-12-08",
  startsAt: "2026-12-09T00:30:00.000Z",
  status: "final",
  away: "BOS",
  home: "ATL",
  awayScore: 111,
  homeScore: 97,
};

function book(key: string, over: number, under: number, markets: readonly string[] = ["h2h", "spreads", "totals"]): OddsBookmaker {
  const all = [
    {
      key: "h2h",
      outcomes: [
        { name: "Chicago Bulls", price: 260 },
        { name: "Orlando Magic", price: -320 },
      ],
    },
    {
      key: "spreads",
      outcomes: [
        { name: "Chicago Bulls", price: -115, point: 8.5 },
        { name: "Orlando Magic", price: -105, point: -8.5 },
      ],
    },
    {
      key: "totals",
      outcomes: [
        { name: "Over", price: -105, point: over },
        { name: "Under", price: -115, point: under },
      ],
    },
  ];
  return { key, markets: all.filter((market) => markets.includes(market.key)) };
}

function event(bookmakers: OddsBookmaker[], commence = "2026-12-11T00:00:00.000Z"): OddsEvent {
  return {
    commence_time: commence,
    away_team: "Chicago Bulls",
    home_team: "Orlando Magic",
    bookmakers,
  };
}

describe("saved lines", () => {
  it("reads tip as the US slate date", () => {
    expect(slateDate("2026-12-11T00:00:00.000Z")).toBe("2026-12-10");
  });

  it("keeps a future game's line and leaves a final with no saved line empty", () => {
    const lines = savedLinesFromEvents([event([book("fanduel", 220.5, 222.5)])], [FUTURE, FINAL], NBA_TEAMS, NOW);
    const games = buildRealGames([FINAL, FUTURE], NBA_TEAMS, lines);
    const upcoming = games.find((game) => game.id === "chi-orl");
    const final = games.find((game) => game.id === "bos-atl");
    expect(upcoming?.markets?.spread.away).toMatchObject({ line: 8.5, price: -115, book: "FD" });
    expect(upcoming?.markets?.moneyline.home.price).toBe(-320);
    expect(upcoming?.markets?.total.over.line).toBe(220.5);
    expect(upcoming?.markets?.total.under.line).toBe(222.5);
    expect(final?.markets).toBeNull();
    expect(final?.away.score).toBe(111);
  });

  it("does not invent a total from the two sides or from a book that never posted one", () => {
    const partial = marketsFromBookmaker(book("fanduel", 220.5, 222.5, ["h2h", "spreads"]), "Chicago Bulls", "Orlando Magic");
    expect(partial).toBeNull();
    const posted = marketsFromBookmaker(book("draftkings", 220.5, 222.5), "Chicago Bulls", "Orlando Magic");
    expect(posted?.total.over.line).toBe(220.5);
    expect(posted?.total.under.line).toBe(222.5);
    expect(posted?.total.over.line).not.toBe(((posted?.spread.away.line ?? 0) + (posted?.spread.home.line ?? 0)) / 2);
    expect(posted?.total.over.line).not.toBe((220.5 + 222.5) / 2);
  });

  it("uses the first preferred book that posted all three markets", () => {
    const lines = savedLinesFromEvents(
      [event([book("fanduel", 200, 200, ["spreads"]), book("draftkings", 220.5, 222.5), book("betmgm", 230, 230)])],
      [FUTURE],
      NBA_TEAMS,
      NOW,
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]?.book).toBe("DK");
    expect(lines[0]?.total.over.line).toBe(220.5);
  });

  it("drops an event that has already tipped", () => {
    const tipped: RealScheduleRow = { ...FUTURE, date: "2026-12-08", startsAt: "2026-12-09T00:00:00.000Z", status: "final", awayScore: 100, homeScore: 90 };
    const lines = savedLinesFromEvents([event([book("fanduel", 220.5, 222.5)], "2026-12-09T00:00:00.000Z")], [tipped], NBA_TEAMS, NOW);
    expect(lines).toEqual([]);
    expect(buildRealGames([tipped], NBA_TEAMS, lines)[0]?.markets).toBeNull();
  });
});
