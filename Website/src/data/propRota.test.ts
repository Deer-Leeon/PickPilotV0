import { describe, expect, it } from "vitest";
import type { SavedGameId } from "./fixtures/nba/realGoat";
import { nextPropGame, oldestTonight, propChecks, type PropCheck } from "./propRota";

const MINUTE = 60_000;
const today = "2026-12-23";
const now = 1_000 * MINUTE;

function game(vendorId: number, date = today, state: SavedGameId["state"] = "scheduled"): SavedGameId {
  return { vendorId, date, state, away: "BOS", home: "NYK", season: 2026 };
}

function ask(games: SavedGameId[], checks: [number, PropCheck][] = [], more: { opened?: number[]; turn?: number } = {}) {
  return nextPropGame(games, { today, now, checks: new Map(checks), opened: new Set(more.opened), turn: more.turn ?? 0 })?.vendorId ?? null;
}

const ago = (minutes: number, empty = false): PropCheck => ({ at: now - minutes * MINUTE, empty });

describe("nextPropGame", () => {
  it("takes tonight before a later night, and the longest unchecked first", () => {
    expect(ask([game(1, "2026-12-25"), game(2), game(3)], [[2, ago(5)], [3, ago(9)]])).toBe(3);
    expect(ask([game(2), game(3)], [[2, ago(5)]])).toBe(3);
  });

  it("gives one check in six to the other nights", () => {
    const games = [game(1), game(2, "2026-12-25")];
    expect([0, 1, 2, 3, 4, 5, 6].map((turn) => ask(games, [], { turn }))).toEqual([1, 1, 1, 1, 1, 2, 1]);
  });

  it("checks a game with no props less often", () => {
    expect(ask([game(1)], [[1, ago(10, true)]])).toBeNull();
    expect(ask([game(1)], [[1, ago(10)]])).toBe(1);
    const later = [game(8, "2026-12-25"), game(9, "2026-12-27")];
    expect(ask(later, [[8, ago(1)], [9, ago(120, true)]])).toBeNull();
    expect(ask(later, [[8, ago(1)], [9, ago(120)]])).toBe(9);
  });

  it("asks a started game once for its opening line, and a postponed game never", () => {
    const games = [game(1, today, "in_progress"), game(2, today, "final"), game(3, today, "postponed")];
    expect(ask(games)).toBe(1);
    expect(ask(games, [], { opened: [1] })).toBe(2);
    expect(ask(games, [], { opened: [1, 2] })).toBeNull();
    expect(ask(games, [[1, ago(5)]])).toBe(2);
  });

  it("goes round all of tonight's 15 games within 10 minutes at two checks a minute", () => {
    const games = [...Array.from({ length: 15 }, (_, index) => game(index + 1)), ...Array.from({ length: 44 }, (_, index) => game(100 + index, "2026-12-26"))];
    const checks = new Map<number, PropCheck>();
    let oldest = 0;
    for (let turn = 0; turn < 120; turn += 1) {
      const at = now + turn * 30_000;
      const next = nextPropGame(games, { today, now: at, checks, opened: new Set(), turn });
      if (next) checks.set(next.vendorId, { at, empty: false });
      oldest = Math.max(oldest, oldestTonight(games, { today, now: at, checks }) ?? 0);
    }
    expect(oldest).toBeGreaterThan(0);
    expect(oldest).toBeLessThanOrEqual(10 * MINUTE);
  });
});

describe("propChecks", () => {
  it("spends two of five on props, one during live games, and more on the paid plan", () => {
    expect(propChecks(5, 1)).toBe(2);
    expect(propChecks(5, 3)).toBe(1);
    expect(propChecks(600, 3)).toBe(10);
  });
});

describe("oldestTonight", () => {
  it("says nothing until every game tonight was checked", () => {
    const games = [game(1), game(2)];
    expect(oldestTonight(games, { today, now, checks: new Map([[1, ago(3)]]) })).toBeNull();
    expect(oldestTonight(games, { today, now, checks: new Map([[1, ago(3)], [2, ago(7)]]) })).toBe(7 * MINUTE);
    expect(oldestTonight([game(1, today, "final")], { today, now, checks: new Map() })).toBeNull();
  });
});
