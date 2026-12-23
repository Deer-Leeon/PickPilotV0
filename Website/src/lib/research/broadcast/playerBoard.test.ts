import { describe, expect, it } from "vitest";
import type { Grade, OppRanks, StatId } from "@/data/types";
import { studioLinks } from "@/lib/routes";
import type { PropLogGame } from "./propLog";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";
import { boardRows, leaguePerformers, topPerformers, visibleBoard } from "./playerBoard";
import { playerBoardStandOuts } from "../standOuts/playerBoard";
import { FIGURE_MAX_LENGTH, MIN_STAND_OUT_SAMPLE } from "../standOuts/standOut";

function log(values: number[]): PropLogGame[] {
  return values.map((pts, index) => ({
    id: `g${index}`,
    date: `2026-12-${String(index + 1).padStart(2, "0")}`,
    pts,
    reb: pts,
    ast: pts,
    threes: pts,
  }));
}

function player(
  id: string,
  stat: StatId | null,
  values: number[],
  options: { line?: number; grade?: Grade; home?: boolean; rank?: number | null; price?: number; name?: string } = {},
): BroadcastPropPlayer {
  const line = options.line ?? 10.5;
  return {
    id,
    name: options.name ?? `Player ${id}`,
    position: "G",
    headshotKey: null,
    teamAbbr: options.home ? "BOS" : "NYK",
    opponentAbbr: options.home ? "NYK" : "BOS",
    isHome: options.home ?? false,
    prop: stat ? { stat, line, grade: options.grade ?? "B", overPrice: options.price ?? -110, overBook: "FD", underPrice: -110, underBook: "FD" } : null,
    hits: null,
    log: log(values),
    impactNote: null,
    oppRank: options.rank == null ? null : { rank: options.rank, label: "vs G" },
    zones: [],
    opponentDefRank: null,
    opponentName: null,
    out: false,
  };
}

function ranks(partial: Partial<OppRanks> = {}): OppRanks {
  return {
    dvp: null,
    pnr: null,
    defRtg: null,
    pace: null,
    iso: null,
    transition: null,
    ftRate: null,
    rebAllowed: null,
    zoneAtb3: null,
    zoneRim: null,
    paintPts: null,
    pullUp: null,
    catchShoot: null,
    corner3: null,
    ...partial,
  };
}

function slate(players: BroadcastPropPlayer[]): BroadcastPropGame[] {
  return [{ id: "nyk-bos", label: "NYK @ BOS", awayAbbr: "NYK", homeAbbr: "BOS", tip: "7:00 PM", lineup: "confirmed", players }];
}

describe("board rows", () => {
  it("reads the last 10 as a rate, and leaves a push out of the over", () => {
    const [row] = boardRows(slate([player("a", "PTS", [12, 12, 12, 12, 12, 12, 12, 12, 8, 8])]));
    expect(row).toMatchObject({ hits: 8, total: 10, rate: 0.8, matchup: "@ BOS" });
    expect(row!.bars.map(([, hit]) => hit)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 0, 0]);
    expect(row!.bars[0]![0]).toBe(1);
    expect(row!.bars[8]![0]).toBeCloseTo(8 / 12);

    const [push] = boardRows(slate([player("b", "PTS", [10, 12], { line: 10 })]));
    expect(push!.bars.map(([, hit]) => hit)).toEqual([0, 1]);
    expect(push).toMatchObject({ hits: 1, total: 1, rate: 1 });
  });

  it("leaves a missing log out of the sample, and Over stays strictly greater than the line", () => {
    const [missing] = boardRows(slate([player("gone", "PTS", [])]));
    expect(missing).toMatchObject({ hits: null, total: null, rate: null, bars: [] });

    const [push] = boardRows(slate([player("push", "PTS", [10.5, 11], { line: 10.5 })]));
    expect(push!.bars.map(([, hit]) => hit)).toEqual([0, 1]);
    expect(push).toMatchObject({ hits: 1, total: 1, rate: 1 });

    const [empty] = boardRows(slate([player("empty", "PTS", [], { line: 10.5 })]));
    expect(empty).toMatchObject({ hits: null, total: null, rate: null });
  });

  it("keeps a player with no line, and does not treat a missing sample as 0%", () => {
    const [open, priced] = boardRows(slate([player("open", null, [20, 20]), player("priced", "PTS", [], { price: 0, home: true })]));
    expect(open).toMatchObject({ stat: "PTS", line: null, overPrice: null, rate: null, hits: null, total: null });
    expect(open!.bars).toHaveLength(2);
    expect(open!.bars.every(([, hit]) => hit === null)).toBe(true);
    expect(priced).toMatchObject({ overPrice: null, rate: null, matchup: "vs NYK", bars: [] });
  });

  it("keeps every player on a stat chip and uses that stat's posted line", () => {
    const rows = boardRows(
      slate([
        player("low", "PTS", [12, 8, 8, 8, 8], { line: 9.5, name: "Aaron Low" }),
        player("open", null, [6, 4, 9], { name: "Bea Open" }),
      ]),
      new Map([
        [
          "low",
          {
            props: [
              { stat: "PTS", line: 9.5, overPrice: -110, grade: "B" },
              { stat: "REB", line: 4.5, overPrice: -120, grade: "A" },
            ],
            ranks: ranks({ defRtg: 28, rebAllowed: 4 }),
          },
        ],
        ["open", { props: [], ranks: ranks({ defRtg: 12, rebAllowed: 22 }) }],
      ]),
    );
    const reb = visibleBoard(rows, "", "REB", "slate");
    expect(reb.map((row) => row.id)).toEqual(["low", "open"]);
    expect(reb[0]).toMatchObject({ stat: "REB", line: 4.5, overPrice: -120, grade: "A", defenseRank: 4, rate: 1, hits: 5, total: 5 });
    expect(reb[1]).toMatchObject({ stat: "REB", line: null, rate: null, defenseRank: 22 });
    expect(reb[1]!.bars.every(([, hit]) => hit === null)).toBe(true);
    expect(visibleBoard(rows, "", "PTS", "slate")[1]).toMatchObject({ line: null, defenseRank: 12 });
    expect(topPerformers(reb).map((row) => row.id)).toEqual(["low"]);
  });

  it("filters by name and sorts a missing rate or grade last", () => {
    const rows = boardRows(
      slate([
        player("low", "PTS", [12, 8, 8, 8, 8], { grade: "A", name: "Aaron Low" }),
        player("high", "REB", [20, 20, 20, 20, 20], { grade: "C", name: "Zoe High" }),
        player("none", null, [], { name: "Mia None" }),
      ]),
    );
    expect(visibleBoard(rows, " high ", "ALL", "slate").map((row) => row.id)).toEqual(["high"]);
    expect(visibleBoard(rows, "", "PTS", "slate").map((row) => row.id)).toEqual(["low", "high", "none"]);
    expect(visibleBoard(rows, "", "PTS", "slate")[1]).toMatchObject({ id: "high", line: null, rate: null, stat: "PTS" });
    expect(visibleBoard(rows, "", "ALL", "hitRate").map((row) => row.id)).toEqual(["high", "low", "none"]);
    expect(visibleBoard(rows, "", "ALL", "grade").map((row) => row.id)).toEqual(["low", "high", "none"]);
  });

  it("leaves a run shorter than five out of the strip", () => {
    const rows = boardRows(
      slate([
        player("short", "PTS", [20, 20, 20, 20]),
        player("long", "PTS", [12, 12, 12, 12, 8], { name: "Long Run" }),
        player("best", "PTS", [20, 20, 20, 20, 20], { name: "Best Run" }),
      ]),
    );
    expect(topPerformers(rows).map((row) => row.id)).toEqual(["best", "long"]);
    expect(topPerformers(visibleBoard(rows, "", "REB", "hitRate"))).toEqual([]);
  });

  it("returns every qualifier, in the same order, when the count covers the list", () => {
    const rows = boardRows(
      slate(
        [0, 1, 2, 3, 4, 5].map((index) =>
          player(`p${index}`, "PTS", [20, 20, 20, 20, 12 - index], { name: `Player ${index}` }),
        ),
      ),
    );
    const ranked = topPerformers(rows, rows.length).map((row) => row.id);
    expect(ranked).toHaveLength(6);
    expect(topPerformers(rows).map((row) => row.id)).toEqual(ranked.slice(0, 5));
  });
});

describe("league performers", () => {
  function night(id: string, players: BroadcastPropPlayer[]): BroadcastPropGame {
    return { id, label: id, awayAbbr: "NYK", homeAbbr: "BOS", tip: "7:00 PM", lineup: "confirmed", players };
  }

  it("keeps who played their final, best rate first, featured then the next", () => {
    const six = (last: number) => [20, 20, 20, 20, 20, last];
    const games = [
      night("early", [player("again", "PTS", six(20), { name: "Again" })]),
      night("last", [
        player("best", "PTS", six(20), { name: "Best" }),
        player("next", "PTS", six(8), { name: "Next" }),
        player("third", "PTS", [20, 20, 20, 20, 8, 8], { name: "Third" }),
        player("rest", "PTS", [20, 20, 20, 8, 8, 8], { name: "Rest" }),
        player("sat", "PTS", [30, 30, 30, 30, 30], { name: "Sat" }),
        player("again", "PTS", [8, 8, 8, 8, 8, 8], { name: "Again" }),
      ]),
    ];
    const dates = new Map([
      ["early", "2026-12-05"],
      ["last", "2026-12-06"],
    ]);
    const picked = leaguePerformers(games, dates);
    expect(picked.rows.map((row) => row.id)).toEqual(["best", "next", "third", "rest", "again"]);
    expect(picked.dates).toEqual({
      best: "2026-12-06",
      next: "2026-12-06",
      third: "2026-12-06",
      rest: "2026-12-06",
      again: "2026-12-06",
    });
  });
});

describe("player board stand outs", () => {
  const links = studioLinks("nba", "2026-12-10");

  it("calls out a clear last-10 rate and a soft defense, and skips a short or middling sample", () => {
    const rows = boardRows(
      slate([
        player("hot", "PTS", [20, 20, 20, 20, 20, 20, 20, 20, 8, 8], { rank: 26, name: "Hot Hand" }),
        player("cold", "PTS", [4, 4, 4, 4, 4, 4, 4, 4, 20, 20], { rank: 8, name: "Cold Hand" }),
        player("mid", "PTS", [20, 20, 20, 20, 20, 4, 4, 4, 4, 4], { name: "Mid Hand" }),
        player("short", "PTS", [30, 30, 30, 30], { rank: 30, name: "Short Hand" }),
      ]),
    );
    const items = playerBoardStandOuts(rows, links);
    expect(items.map((item) => item.id)).toEqual(["board-rate:hot", "board-def:hot", "board-rate:cold"]);
    expect(items[0]).toMatchObject({
      tone: "good",
      subject: "Hot Hand",
      figure: "80%",
      href: links.player("hot", "PTS"),
      targets: ["player:hot"],
    });
    expect(items[0]!.text).toBe("Over 10.5 PTS · 8 of 10 last 10");
    expect(items[1]).toMatchObject({ tone: "good", figure: "#26", text: "Soft matchup", subject: "Hot Hand" });
    expect(items[2]).toMatchObject({ tone: "bad", figure: "20%", subject: "Cold Hand" });
    for (const item of items) {
      expect(item.figure === null || item.figure.length <= FIGURE_MAX_LENGTH).toBe(true);
      expect(item.targets.length).toBeGreaterThan(0);
      const record = item.text.match(/(\d+) of (\d+)/);
      if (record) expect(Number(record[2])).toBeGreaterThanOrEqual(MIN_STAND_OUT_SAMPLE);
    }
  });
});
