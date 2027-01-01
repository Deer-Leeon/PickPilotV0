import { describe, expect, it } from "vitest";
import type { SavedNba } from "./savedNba";
import { tableNeeds, withClosingLookups } from "./tableNeeds";

const none: SavedNba = {
  revision: 0, schedule: [], lines: [], bdlLines: [], logs: [], lineups: [], injuries: { savedAt: null, entries: [] }, props: [], zones: [], averages: [], advanced: [], tracking: [], standings: [], gameIds: [], rosters: [], playTypes: [],
};
/** Rows with only the fields the lookup reads. */
const rows = <K extends keyof SavedNba>(value: unknown): SavedNba[K] => value as SavedNba[K];

describe("tableNeeds", () => {
  it("needs nothing when no row changed", () => {
    expect(tableNeeds(none)).toEqual({ nights: [], vendorIds: [], pricedGames: new Set(), closingGames: new Set() });
  });

  it("names each night once, from every dated list", () => {
    const dated = ["schedule", "gameIds", "logs", "advanced", "zones"] as const;
    const changed = { ...none };
    dated.forEach((key, index) => Object.assign(changed, { [key]: [{ date: `2026-12-2${index}`, playerId: 1, vendorId: 9 }] }));
    changed.props = rows<"props">([{ date: "2026-12-20", away: "NYK", home: "BOS", playerId: 1 }]);
    changed.bdlLines = rows<"bdlLines">([{ date: "2026-12-26", id: "nyk-bos" }]);
    changed.lines = rows<"lines">([{ date: "2026-12-27", id: "nyk-bos" }]);
    changed.lineups = rows<"lineups">([{ date: "2026-12-28", awayPlayers: [], homePlayers: [] }]);
    expect(tableNeeds(changed).nights).toEqual(["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-26", "2026-12-27", "2026-12-28"]);
  });

  it("names each player and game id once, from every list that carries one", () => {
    const date = "2026-12-23";
    const needs = tableNeeds({
      ...none,
      logs: rows<"logs">([{ date, playerId: 1 }]),
      props: rows<"props">([{ date, away: "NYK", home: "BOS", playerId: 1 }, { date, away: "NYK", home: "BOS", playerId: 2 }]),
      advanced: rows<"advanced">([{ date, playerId: 3 }]),
      zones: rows<"zones">([{ date, playerId: 4 }]),
      injuries: rows<"injuries">({ savedAt: null, entries: [{ playerId: 5 }] }),
      lineups: rows<"lineups">([{ date, awayPlayers: [{ playerId: 6 }], homePlayers: [{ playerId: 7 }] }]),
      gameIds: rows<"gameIds">([{ date, vendorId: 900 }]),
      rosters: rows<"rosters">([{ playerId: 8 }]),
    });
    expect([...needs.vendorIds].sort()).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "900"]);
  });

  it("writes a priced game the same way from a line and from a prop", () => {
    const needs = tableNeeds({
      ...none,
      schedule: rows<"schedule">([{ date: "2026-12-23", away: "LAL", home: "DEN" }]),
      bdlLines: rows<"bdlLines">([{ date: "2026-12-23", id: "nyk-bos" }]),
      props: rows<"props">([{ date: "2026-12-23", away: "NYK", home: "BOS", playerId: 1 }]),
    });
    expect([...needs.pricedGames]).toEqual(["2026-12-23|NYK|BOS"]);
  });

  it("closes a game that just ended, even when none of its prices changed", () => {
    const schedule = rows<"schedule">([{ date: "2026-12-23", away: "LAL", home: "DEN", status: "final" }, { date: "2026-12-23", away: "BOS", home: "NYK", status: "live" }]);
    const needs = tableNeeds({ ...none, schedule });
    expect(needs.pricedGames.size).toBe(0);
    expect([...needs.closingGames]).toEqual(["2026-12-23|LAL|DEN"]);
  });

  it("looks up every final on a night being written, and the players those props name", () => {
    const changed = tableNeeds({
      ...none,
      schedule: rows<"schedule">([{ date: "2026-12-23", away: "DAL", home: "SAC", status: "final" }]),
    });
    const saved = {
      ...none,
      schedule: rows<"schedule">([
        { date: "2026-12-23", away: "DAL", home: "SAC", status: "final" },
        { date: "2026-12-23", away: "DEN", home: "LAL", status: "final" },
        { date: "2026-12-23", away: "GSW", home: "LAC", status: "live" },
        { date: "2026-12-22", away: "BOS", home: "NYK", status: "final" },
      ]),
      props: rows<"props">([
        { date: "2026-12-23", away: "DEN", home: "LAL", playerId: 11 },
        { date: "2026-12-23", away: "GSW", home: "LAC", playerId: 12 },
      ]),
    };
    const needs = withClosingLookups(changed, saved);
    expect([...needs.closingGames].sort()).toEqual(["2026-12-23|DAL|SAC", "2026-12-23|DEN|LAL"]);
    expect(needs.vendorIds).toEqual(["11"]);
  });
});
