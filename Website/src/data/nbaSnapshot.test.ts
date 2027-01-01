import { describe, expect, it } from "vitest";
import { packNbaSnapshot, parsePublishedRevision, unpackNbaSnapshot } from "./nbaSnapshot";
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
  tracking: [],
  playTypes: [],
  standings: [],
  gameIds: [],
  rosters: [],
};

describe("NBA read snapshot", () => {
  it("round-trips the save the pages read", () => {
    expect(unpackNbaSnapshot(packNbaSnapshot(sample))).toEqual(sample);
  });

  it("rejects bytes that are not a snapshot", () => {
    expect(unpackNbaSnapshot(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it("reads an older snapshot that has no roster", () => {
    const older = { ...sample };
    delete (older as { rosters?: unknown }).rosters;
    expect(unpackNbaSnapshot(packNbaSnapshot(older))?.rosters).toEqual([]);
  });

  it("reads the revision file a page checks before the snapshot", () => {
    expect(parsePublishedRevision('{"revision":230}')).toBe(230);
  });

  it("rejects a revision file that does not name a revision", () => {
    expect(parsePublishedRevision('{"revision":"230"}')).toBeNull();
    expect(parsePublishedRevision("230")).toBeNull();
  });
});
