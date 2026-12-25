import { describe, expect, it } from "vitest";
import type { SavedCbb } from "./savedCbbLoad";
import { tableChangesCbb } from "./tableChangesCbb";

const base: SavedCbb = {
  revision: 0,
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

const game = (date: string, id: string) => ({ date, id }) as SavedCbb["games"][number];

describe("tableChangesCbb", () => {
  it("is null when nothing changed", () => {
    const now = { ...base, games: [game("2026-12-20", "1")] };
    expect(tableChangesCbb(now, now)).toBeNull();
  });

  it("works a first copy off over several runs, newest nights first", () => {
    const now = { ...base, games: [game("2026-12-19", "1"), game("2026-12-20", "2"), game("2026-12-21", "3")] };
    const first = tableChangesCbb(null, now, 2);
    expect(first?.changed.games.map((row) => row.date)).toEqual(["2026-12-20", "2026-12-21"]);
    expect(first?.nightsLeft).toBe(1);
    const second = tableChangesCbb(first!.synced, now, 2);
    expect(second?.changed.games.map((row) => row.date)).toEqual(["2026-12-19"]);
    expect(tableChangesCbb(second!.synced, now, 2)).toBeNull();
  });
});
