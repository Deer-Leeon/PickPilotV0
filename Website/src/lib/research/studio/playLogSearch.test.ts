import { describe, expect, it } from "vitest";
import type { LivePlay } from "./mockupLive";
import { filterPlayLog, playMatchesKind, playMatchesQuery, playMatchesView } from "./playLogSearch";

function play(partial: Partial<LivePlay> & Pick<LivePlay, "order" | "text">): LivePlay {
  return {
    type: "Play",
    homeScore: 10,
    awayScore: 8,
    period: 1,
    clock: "8:00",
    scoring: false,
    shooting: false,
    scoreValue: null,
    pointsAttempted: null,
    team: "OKC",
    x: null,
    y: null,
    names: [],
    ...partial,
  };
}

const shaiThree = play({
  order: 3,
  text: "Shai Gilgeous-Alexander makes 26-foot three point jumper (Jalen Williams assists)",
  type: "Made Shot",
  scoring: true,
  shooting: true,
  scoreValue: 3,
  names: ["Shai Gilgeous-Alexander", "Jalen Williams"],
});

const dortBoard = play({
  order: 2,
  text: "Luguentz Dort defensive rebound",
  type: "Defensive Rebound",
  names: ["Luguentz Dort"],
});

const miss = play({
  order: 1,
  text: "Chet Holmgren misses 12-foot jumper",
  type: "Missed Shot",
  shooting: true,
  names: ["Chet Holmgren"],
});

describe("playMatchesKind", () => {
  it("keeps makes, misses, scoring and rebounds apart", () => {
    expect(playMatchesKind(shaiThree, "makes")).toBe(true);
    expect(playMatchesKind(miss, "misses")).toBe(true);
    expect(playMatchesKind(shaiThree, "scoring")).toBe(true);
    expect(playMatchesKind(dortBoard, "rebounds")).toBe(true);
    expect(playMatchesKind(dortBoard, "makes")).toBe(false);
  });
});

describe("playMatchesQuery", () => {
  it("finds a player by last name, initials, or a teammate named on the play", () => {
    expect(playMatchesQuery(shaiThree, "gilgeous")).toBe(true);
    expect(playMatchesQuery(shaiThree, "sga")).toBe(true);
    expect(playMatchesQuery(shaiThree, "jalen")).toBe(true);
    expect(playMatchesQuery(dortBoard, "shai")).toBe(false);
  });

  it("reads a synonym and requires every word", () => {
    expect(playMatchesQuery(dortBoard, "board")).toBe(true);
    expect(playMatchesQuery(shaiThree, "shai three")).toBe(true);
    expect(playMatchesQuery(shaiThree, "dort three")).toBe(false);
  });

  it("does not treat a short word as a hit inside another word", () => {
    expect(playMatchesQuery(dortBoard, "to")).toBe(false);
    expect(playMatchesQuery(miss, "3")).toBe(false);
    expect(playMatchesQuery(shaiThree, "3")).toBe(true);
  });

  it("does not treat a clock digit as a three", () => {
    const foul = play({
      order: 4,
      text: "Shai Gilgeous-Alexander personal foul",
      type: "Personal Foul",
      clock: "5.3",
      names: ["Shai Gilgeous-Alexander"],
    });
    expect(playMatchesQuery(foul, "three")).toBe(false);
    expect(playMatchesQuery(foul, "shai three")).toBe(false);
  });

  it("keeps every play when the query is empty", () => {
    expect(playMatchesQuery(miss, "  ")).toBe(true);
  });
});

describe("filterPlayLog", () => {
  it("applies the kind and the search together", () => {
    expect(filterPlayLog([shaiThree, dortBoard, miss], "makes", "shai").map((row) => row.order)).toEqual([3]);
    expect(filterPlayLog([shaiThree, dortBoard, miss], "rebounds", "dort").map((row) => row.order)).toEqual([2]);
  });
});

describe("playMatchesView", () => {
  const clubs = { away: "OKC", home: "MIN" };
  const wolves = play({
    order: 5,
    text: "Anthony Edwards misses 18-foot jumper",
    type: "Missed Shot",
    shooting: true,
    team: "MIN",
    names: ["Anthony Edwards"],
  });
  const timeout = play({
    order: 6,
    text: "Timeout",
    type: "Timeout",
    team: null,
  });

  it("keeps every play on Both, one club on a club view, and named plays on Him", () => {
    expect(playMatchesView(shaiThree, "both", "Shai Gilgeous-Alexander", clubs)).toBe(true);
    expect(playMatchesView(wolves, "both", "Shai Gilgeous-Alexander", clubs)).toBe(true);
    expect(playMatchesView(shaiThree, "away", "", clubs)).toBe(true);
    expect(playMatchesView(wolves, "away", "", clubs)).toBe(false);
    expect(playMatchesView(wolves, "home", "", clubs)).toBe(true);
    expect(playMatchesView(timeout, "away", "", clubs)).toBe(false);
    expect(playMatchesView(shaiThree, "him", "Shai Gilgeous-Alexander", clubs)).toBe(true);
    expect(playMatchesView(dortBoard, "him", "Shai Gilgeous-Alexander", clubs)).toBe(false);
  });
});
