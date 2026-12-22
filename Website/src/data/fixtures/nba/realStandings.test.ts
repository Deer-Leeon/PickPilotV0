import { describe, expect, it } from "vitest";
import { parseStandingRecord, rankSavedStandings, savedStandingsFromResponse } from "./realStandings";

describe("parseStandingRecord", () => {
  it("reads a wins-losses pair", () => {
    expect(parseStandingRecord("12-8")).toEqual({ wins: 12, losses: 8 });
  });

  it("leaves an unreadable record missing", () => {
    expect(parseStandingRecord("12–8")).toBeNull();
    expect(parseStandingRecord("")).toBeNull();
    expect(parseStandingRecord(null)).toBeNull();
  });
});

describe("savedStandingsFromResponse", () => {
  it("keeps the rank, record, home, and road, and drops a row with no club", () => {
    const rows = savedStandingsFromResponse(
      {
        data: [
          {
            team: { abbreviation: "cle", conference: "East" },
            conference_rank: 3,
            wins: 9,
            losses: 12,
            home_record: "6-5",
            road_record: "3-7",
            season: 2026,
          },
          {
            team: { conference: "West" },
            conference_rank: 1,
            wins: 20,
            losses: 2,
            home_record: "10-1",
            road_record: "10-1",
            season: 2026,
          },
          {
            team: { abbreviation: "OKC", conference: "West" },
            conference_rank: 0,
            wins: 18,
            losses: 4,
            home_record: "bad",
            road_record: "9-2",
            season: 2026,
          },
        ],
      },
      2026,
    );
    expect(rows).toEqual([
      {
        abbr: "CLE",
        conference: "East",
        conferenceRank: 3,
        wins: 9,
        losses: 12,
        home: { wins: 6, losses: 5 },
        road: { wins: 3, losses: 7 },
        season: 2026,
      },
      {
        abbr: "OKC",
        conference: "West",
        conferenceRank: null,
        wins: 18,
        losses: 4,
        home: null,
        road: { wins: 9, losses: 2 },
        season: 2026,
      },
    ]);
  });

  it("returns nothing when the response is not a standings list", () => {
    expect(savedStandingsFromResponse({ data: null }, 2026)).toEqual([]);
    expect(savedStandingsFromResponse(null, 2026)).toEqual([]);
  });
});

describe("rankSavedStandings", () => {
  it("ranks each conference by winning percentage, then wins", () => {
    const ranked = rankSavedStandings([
      { abbr: "CLE", conference: "East", conferenceRank: null, wins: 9, losses: 12, home: null, road: null, season: 2026 },
      { abbr: "BOS", conference: "East", conferenceRank: null, wins: 16, losses: 5, home: null, road: null, season: 2026 },
      { abbr: "OKC", conference: "West", conferenceRank: null, wins: 18, losses: 4, home: null, road: null, season: 2026 },
    ]);
    expect(ranked.find((row) => row.abbr === "BOS")?.conferenceRank).toBe(1);
    expect(ranked.find((row) => row.abbr === "CLE")?.conferenceRank).toBe(2);
    expect(ranked.find((row) => row.abbr === "OKC")?.conferenceRank).toBe(1);
  });
});
