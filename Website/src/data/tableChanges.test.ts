import { describe, expect, it } from "vitest";
import type { SavedNba } from "./savedNba";
import { syncWait } from "./syncWait";
import { tableChanges } from "./tableChanges";

const base: SavedNba = {
  revision: 0, schedule: [], lines: [], bdlLines: [], logs: [], lineups: [], injuries: { savedAt: null, entries: [] }, props: [], zones: [], averages: [], advanced: [], tracking: [], standings: [], gameIds: [], rosters: [], playTypes: [],
};
const prop = (date: string, line: number) => ({ date, line }) as SavedNba["props"][number];
const save = (...props: SavedNba["props"]): SavedNba => ({ ...base, props });

describe("tableChanges", () => {
  it("is null when nothing changed, whatever time the injuries were saved", () => {
    const now = { ...save(prop("2026-12-20", 1)), injuries: { savedAt: "2026-12-23T10:00:00Z", entries: [] } };
    expect(tableChanges(save(prop("2026-12-20", 1)), now)).toBeNull();
  });

  it("writes only the changed rows", () => {
    const found = tableChanges(save(prop("2026-12-20", 1), prop("2026-12-21", 1)), save(prop("2026-12-20", 1), prop("2026-12-21", 2)));
    expect(found?.changed.props).toEqual([prop("2026-12-21", 2)]);
    expect(found?.synced.props).toHaveLength(2);
    expect(found?.nightsLeft).toBe(0);
  });

  it("works a first copy off over several runs, newest nights first", () => {
    const now = save(prop("2026-12-19", 1), prop("2026-12-20", 1), prop("2026-12-21", 1));
    const first = tableChanges(null, now, 2);
    expect(first?.changed.props.map((row) => row.date)).toEqual(["2026-12-20", "2026-12-21"]);
    expect(first?.nightsLeft).toBe(1);
    const second = tableChanges(first!.synced, now, 2);
    expect(second?.changed.props.map((row) => row.date)).toEqual(["2026-12-19"]);
    expect(tableChanges(second!.synced, now, 2)).toBeNull();
  });
});

describe("syncWait", () => {
  it("is ten minutes, then doubles up to two hours", () => {
    expect([0, 1, 2, 9].map((failures) => syncWait(failures) / 60_000)).toEqual([10, 20, 40, 120]);
  });
});
