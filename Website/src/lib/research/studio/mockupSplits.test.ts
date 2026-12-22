import { describe, expect, it } from "vitest";
import { venuePoints, venueSplits, type SplitGame } from "./mockupSplits";

const GAMES: SplitGame[] = [
  { atHome: true, neutral: false, score: 80, opponentScore: 70 },
  { atHome: true, neutral: false, score: 70, opponentScore: 60 },
  { atHome: false, neutral: false, score: 60, opponentScore: 62 },
  { atHome: true, neutral: true, score: 75, opponentScore: 70 },
  { atHome: false, neutral: true, score: 55, opponentScore: 58 },
];

describe("venueSplits", () => {
  it("counts home, road, and a saved neutral flag", () => {
    expect(
      venueSplits([
        { atHome: true, neutral: false, score: 80, opponentScore: 70 },
        { atHome: false, neutral: false, score: 60, opponentScore: 62 },
        { atHome: true, neutral: true, score: 75, opponentScore: 70 },
        { atHome: false, neutral: true, score: 55, opponentScore: 58 },
      ]),
    ).toEqual({
      home: { wins: 1, losses: 0 },
      road: { wins: 0, losses: 1 },
      neutral: { wins: 1, losses: 1 },
    });
  });

  it("leaves a missing flag out of every split, and a missing neutral record blank", () => {
    expect(venueSplits([{ atHome: true, neutral: null, score: 80, opponentScore: 70 }])).toEqual({
      home: null,
      road: null,
      neutral: null,
    });
    expect(venueSplits([{ atHome: true, neutral: false, score: 80, opponentScore: 70 }]).neutral).toBeNull();
  });

  it("keeps the same records after the venue rule moved into venueOf", () => {
    expect(venueSplits(GAMES)).toEqual({ home: { wins: 2, losses: 0 }, road: { wins: 0, losses: 1 }, neutral: { wins: 1, losses: 1 } });
  });
});

describe("venuePoints", () => {
  it("averages the club's own points at home, on the road and at neutral sites", () => {
    expect(venuePoints(GAMES)).toEqual({ home: 75, road: 60, neutral: 65 });
  });

  it("leaves out a missing flag and a tie", () => {
    expect(
      venuePoints([
        { atHome: true, neutral: null, score: 90, opponentScore: 70 },
        { atHome: true, neutral: false, score: 70, opponentScore: 70 },
        { atHome: true, neutral: false, score: 80, opponentScore: 70 },
      ]),
    ).toEqual({ home: 80, road: null, neutral: null });
  });

  it("is null for a venue with no games, never zero", () => {
    expect(venuePoints([])).toEqual({ home: null, road: null, neutral: null });
    expect(venuePoints([{ atHome: false, neutral: false, score: 60, opponentScore: 62 }])).toEqual({ home: null, road: 60, neutral: null });
  });
});
