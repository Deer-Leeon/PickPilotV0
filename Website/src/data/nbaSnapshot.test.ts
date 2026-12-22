import { describe, expect, it } from "vitest";
import { packNbaSnapshot, unpackNbaSnapshot } from "./nbaSnapshot";
import type { SavedNba } from "./savedNba";

const sample: SavedNba = {
  revision: 4,
  schedule: [],
  lines: [],
  bdlLines: [],
  logs: [],
  lineups: [],
  injuries: { savedAt: null, entries: [] },
  props: [],
  zones: [],
  averages: [],
  advanced: [],
  standings: [],
  gameIds: [],
};

describe("NBA read snapshot", () => {
  it("round-trips the save the pages read", () => {
    expect(unpackNbaSnapshot(packNbaSnapshot(sample))).toEqual(sample);
  });

  it("rejects bytes that are not a snapshot", () => {
    expect(unpackNbaSnapshot(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
