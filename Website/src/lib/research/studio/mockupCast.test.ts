import { describe, expect, it } from "vitest";
import { clubMates, courtSpot, mockupCast, type CastLine } from "./mockupCast";

function line(partial: Partial<CastLine> & Pick<CastLine, "id" | "name" | "team" | "pts">): CastLine {
  return {
    position: "G",
    date: "2026-11-01",
    reb: 0,
    ast: 0,
    fg3m: 0,
    fga: 0,
    ...partial,
  };
}

describe("courtSpot", () => {
  it("reads a guard, a forward, or a center, including a hyphenated listing", () => {
    expect(courtSpot("SG")).toBe("G");
    expect(courtSpot("C-F")).toBe("C");
    expect(courtSpot("F-G")).toBe("F");
    expect(courtSpot("")).toBeNull();
  });
});

describe("mockupCast", () => {
  it("keeps the leading scorer of each of five clubs, and his teammates' totals for that club", () => {
    const cast = mockupCast([
      line({ id: "gus", name: "Gus", team: "LAL", pts: 40, reb: 4 }),
      line({ id: "ann", name: "Ann", team: "BOS", pts: 30, ast: 8 }),
      line({ id: "ben", name: "Ben", team: "BOS", pts: 10, reb: 6 }),
      line({ id: "cam", name: "Cam", team: "NYK", pts: 28 }),
      line({ id: "dee", name: "Dee", team: "MIA", pts: 20 }),
      line({ id: "eve", name: "Eve", team: "DAL", pts: 18 }),
      line({ id: "fay", name: "Fay", team: "DEN", pts: 16 }),
    ]);
    expect(cast.map((player) => player.id)).toEqual(["gus", "ann", "cam", "dee", "eve"]);
    expect(new Set(cast.map((player) => player.teamAbbr)).size).toBe(5);
    const boston = cast.find((player) => player.id === "ann");
    expect(boston?.mates.map((mate) => mate.id).sort()).toEqual(["ann", "ben"]);
    expect(boston?.mates.find((mate) => mate.id === "ann")).toMatchObject({ pts: 30, ast: 8 });
  });

  it("offers a player once, for the club where he scored more, and sums only that club", () => {
    const cast = mockupCast([
      line({ id: "ann", name: "Ann", team: "BOS", pts: 50, date: "2026-11-01" }),
      line({ id: "ann", name: "Ann", team: "LAL", pts: 40, date: "2026-12-01" }),
      line({ id: "ben", name: "Ben", team: "LAL", pts: 12 }),
    ]);
    expect(cast.map((player) => `${player.id}:${player.teamAbbr}`)).toEqual(["ann:BOS", "ben:LAL"]);
    expect(cast[0]?.mates).toEqual([expect.objectContaining({ id: "ann", pts: 50 })]);
    expect(cast[1]?.mates.map((mate) => mate.id).sort()).toEqual(["ann", "ben"]);
    expect(cast[1]?.mates.find((mate) => mate.id === "ann")?.pts).toBe(40);
  });

  it("uses the latest night for his name and spot, and leaves a missing three column null", () => {
    const cast = mockupCast([
      line({ id: "ann", name: "Ann", team: "BOS", pts: 10, position: "G", date: "2026-11-01", fg3m: null }),
      line({ id: "ann", name: "Anne", team: "BOS", pts: 8, position: "F", date: "2026-12-01", fg3m: null }),
      line({ id: "ben", name: "Ben", team: "NYK", pts: 4, fg3m: null }),
      line({ id: "ben", name: "Ben", team: "NYK", pts: 1, fg3m: 2 }),
    ]);
    expect(cast[0]).toMatchObject({ name: "Anne" });
    expect(cast[0]?.mates[0]).toMatchObject({ spot: "F", fg3m: null, pts: 18 });
    expect(cast[1]?.mates[0]?.fg3m).toBe(2);
  });

  it("stops once the clubs with points run out", () => {
    expect(mockupCast([line({ id: "ann", name: "Ann", team: "BOS", pts: 0 })])).toEqual([]);
  });
});

describe("clubMates", () => {
  it("sums attempts per player for any club, and leaves attempts null when no game recorded them", () => {
    const mates = clubMates(
      [
        line({ id: "ann", name: "Ann", team: "GONZ", pts: 20, fga: 14 }),
        line({ id: "ann", name: "Ann", team: "GONZ", pts: 12, fga: 9 }),
        line({ id: "ben", name: "Ben", team: "GONZ", pts: 4, fga: null }),
        line({ id: "cam", name: "Cam", team: "MSU", pts: 30, fga: 20 }),
      ],
      "GONZ",
    );
    expect(mates.map((mate) => [mate.id, mate.pts, mate.fga])).toEqual([
      ["ann", 32, 23],
      ["ben", 4, null],
    ]);
  });
});
