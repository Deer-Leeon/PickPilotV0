import { describe, expect, it } from "vitest";
import { packCbbSnapshot, unpackCbbSnapshot } from "./cbbSnapshot";
import type { SavedCbb } from "./savedCbbLoad";

const sample: SavedCbb = {
  revision: 4,
  clubs: { season: 2026, clubs: [] },
  teams: [],
  games: [],
  logs: [],
  standings: [],
  polls: [],
  odds: [],
  openingOdds: [],
  plays: [],
  teamIds: [],
  gameIds: [],
  playerIds: [],
};

describe("college read snapshot", () => {
  it("round-trips the save the pages read", () => {
    expect(unpackCbbSnapshot(packCbbSnapshot(sample))).toEqual(sample);
  });

  it("rejects bytes that are not a snapshot", () => {
    expect(unpackCbbSnapshot(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
