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
  props: [],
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

  it("keeps one row when the published save stored the same game twice", () => {
    const game = {
      id: "10885063",
      date: "2026-12-22",
      startsAt: "2026-12-23T00:00:00.000Z",
      status: "final" as const,
      away: "2540",
      home: "278",
      awayScore: 56,
      homeScore: 68,
      awayHalves: null,
      homeHalves: null,
      neutral: false,
    };
    const packed = packCbbSnapshot({
      ...sample,
      games: [game, game],
      gameIds: [
        { vendorId: "10885063", id: "10885063" },
        { vendorId: "10885063", id: "10885063" },
      ],
    });
    expect(unpackCbbSnapshot(packed)?.games).toEqual([game]);
    expect(unpackCbbSnapshot(packed)?.gameIds).toEqual([{ vendorId: "10885063", id: "10885063" }]);
  });

  it("opens an old snapshot that has no props file", () => {
    const rest = { ...sample } as Partial<typeof sample>;
    delete rest.props;
    expect(unpackCbbSnapshot(packCbbSnapshot(rest as typeof sample))?.props).toEqual([]);
  });
});
