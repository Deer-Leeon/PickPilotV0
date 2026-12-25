import { describe, expect, it } from "vitest";
import { apRankBefore, latestApRank, pollBeforeTip, top25Record, top25Tiles, type Top25Game, type Top25Poll } from "./mockupTop25";

const POLLS: Top25Poll[] = [
  { publishedAt: "2026-11-09T08:00Z", ranks: [{ team: "57", rank: 1 }, { team: "150", rank: 8 }] },
  { publishedAt: "2026-12-14T08:00Z", ranks: [{ team: "356", rank: 1 }, { team: "248", rank: 3 }] },
];

function game(partial: Partial<Top25Game> & Pick<Top25Game, "id" | "startsAt" | "opponentId">): Top25Game {
  return {
    date: partial.startsAt.slice(0, 10),
    opponentAbbr: "DUKE",
    opponentName: "Duke",
    score: 70,
    opponentScore: 65,
    ...partial,
  };
}

describe("pollBeforeTip", () => {
  it("uses the last poll published before tip", () => {
    expect(pollBeforeTip(POLLS, "2026-12-12T19:00Z")?.publishedAt).toBe("2026-11-09T08:00Z");
    expect(pollBeforeTip(POLLS, "2026-12-14T08:00Z")?.publishedAt).toBe("2026-11-09T08:00Z");
    expect(pollBeforeTip(POLLS, "2026-10-01T00:00Z")).toBeNull();
  });
});

describe("apRankBefore", () => {
  it("reads a ranked club, leaves an unranked club blank, and ignores a poll at tip", () => {
    expect(apRankBefore(POLLS, "57", "2026-11-12T00:00Z")).toBe(1);
    expect(apRankBefore(POLLS, "99", "2026-11-12T00:00Z")).toBeNull();
    expect(apRankBefore(POLLS, "356", "2026-12-14T08:00Z")).toBeNull();
    expect(apRankBefore(POLLS, "356", "2026-12-16T00:00Z")).toBe(1);
    expect(apRankBefore(POLLS, "57", "2026-10-01T00:00Z")).toBeNull();
  });
});

describe("latestApRank", () => {
  it("reads the latest saved poll and leaves an unranked club blank", () => {
    expect(latestApRank(POLLS, "356")).toBe(1);
    expect(latestApRank(POLLS, "57")).toBeNull();
    expect(latestApRank([], "356")).toBeNull();
  });
});

describe("top25Record", () => {
  it("counts a ranked opponent from that week's poll", () => {
    const record = top25Record(
      [
        game({ id: "a", startsAt: "2026-11-12T00:00Z", opponentId: "150", score: 80, opponentScore: 70 }),
        game({ id: "b", startsAt: "2026-11-15T00:00Z", opponentId: "99", score: 60, opponentScore: 62 }),
        game({ id: "c", startsAt: "2026-12-16T00:00Z", opponentId: "248", opponentAbbr: "HOU", opponentName: "Houston", score: 68, opponentScore: 71 }),
      ],
      POLLS,
    );
    expect(record).toMatchObject({ wins: 1, losses: 1 });
    expect(record?.games.map((row) => [row.opponentAbbr, row.rank, row.score, row.opponentScore])).toEqual([
      ["HOU", 3, 68, 71],
      ["DUKE", 8, 80, 70],
    ]);
  });

  it("says nothing when the club has no game against a ranked opponent", () => {
    expect(top25Record([game({ id: "a", startsAt: "2026-11-12T00:00Z", opponentId: "99" })], POLLS)).toBeNull();
  });
});

describe("top25Tiles", () => {
  const TIP = "2026-12-20T00:00Z";
  const GAMES: Top25Game[] = [
    game({ id: "a", startsAt: "2026-11-12T00:00Z", opponentId: "150", score: 80, opponentScore: 70 }),
    game({ id: "b", startsAt: "2026-11-15T00:00Z", opponentId: "99", score: 60, opponentScore: 62 }),
    game({ id: "c", startsAt: "2026-12-16T00:00Z", opponentId: "248", opponentAbbr: "HOU", opponentName: "Houston", score: 68, opponentScore: 71 }),
    game({ id: "d", startsAt: "2026-12-18T00:00Z", opponentId: "248", opponentAbbr: "HOU", opponentName: "Houston", score: 74, opponentScore: 70 }),
    game({ id: "e", startsAt: "2026-10-01T00:00Z", opponentId: "57", score: 90, opponentScore: 80 }),
    game({ id: "f", startsAt: "2026-12-21T00:00Z", opponentId: "356", score: 88, opponentScore: 80 }),
  ];

  it("counts vs Top 25, vs unranked, the overall record and the best win from the poll before each game", () => {
    expect(top25Tiles(GAMES, POLLS, TIP)).toEqual({
      top25: { wins: 2, losses: 1 },
      unranked: { wins: 0, losses: 1 },
      overall: { wins: 3, losses: 2 },
      bestWin: { opponentAbbr: "HOU", opponentName: "Houston", rank: 3, score: 74, opponentScore: 70, date: "2026-12-18" },
    });
  });

  it("takes a rank from the poll before that game, not the latest poll", () => {
    const tiles = top25Tiles([game({ id: "a", startsAt: "2026-11-12T00:00Z", opponentId: "150", score: 80, opponentScore: 70 })], POLLS, TIP);
    expect(tiles.top25).toEqual({ wins: 1, losses: 0 });
    expect(tiles.bestWin?.rank).toBe(8);
  });

  it("gives equal ranks to the latest win, and never counts a loss as a best win", () => {
    const tiles = top25Tiles(
      [
        game({ id: "a", startsAt: "2026-12-16T00:00Z", opponentId: "248", opponentAbbr: "HOU", opponentName: "Houston", score: 71, opponentScore: 68 }),
        game({ id: "b", startsAt: "2026-12-18T00:00Z", opponentId: "248", opponentAbbr: "HOU", opponentName: "Houston", score: 74, opponentScore: 70 }),
        game({ id: "c", startsAt: "2026-12-19T00:00Z", opponentId: "356", score: 60, opponentScore: 80 }),
      ],
      POLLS,
      TIP,
    );
    expect(tiles.bestWin).toMatchObject({ rank: 3, score: 74, date: "2026-12-18" });
  });

  it("counts a game with no earlier poll in the overall record only", () => {
    const tiles = top25Tiles([game({ id: "e", startsAt: "2026-10-01T00:00Z", opponentId: "57", score: 90, opponentScore: 80 })], POLLS, TIP);
    expect(tiles).toEqual({ top25: null, unranked: null, overall: { wins: 1, losses: 0 }, bestWin: null });
  });

  it("leaves out games at or after tip", () => {
    expect(top25Tiles([game({ id: "f", startsAt: TIP, opponentId: "356" })], POLLS, TIP)).toEqual({
      top25: null,
      unranked: null,
      overall: null,
      bestWin: null,
    });
  });

  it("says nothing when a tile has no games", () => {
    expect(top25Tiles([], POLLS, TIP)).toEqual({ top25: null, unranked: null, overall: null, bestWin: null });
    expect(top25Tiles([game({ id: "b", startsAt: "2026-11-15T00:00Z", opponentId: "99" })], POLLS, TIP)).toMatchObject({
      top25: null,
      bestWin: null,
    });
  });
});
