import { beforeAll, describe, expect, it } from "vitest";
import { getLeaders } from "@/data/repository";
import type { LeaderRow } from "@/data/types";
import { classicLinks, studioLinks } from "@/lib/routes";
import { LEADER_FILTERS, LEADER_WINDOWS, rankLeaders, selectLeaders } from "../leaders";
import { filterStudioLeaders, rankStudioLeaders } from "../studio/studioLeaders";
import { leaderStandOuts } from "./leaders";
import { STAND_OUT_LIMIT } from "./standOut";
import { standOutTargets } from "./targets";

const links = studioLinks("nba");
const LINKS = classicLinks("nba");
let rows: LeaderRow[];
let row: LeaderRow;
let team: LeaderRow;
let tonight: LeaderRow[];

beforeAll(async () => {
  rows = await getLeaders("nba");
  row = rows.find((entry) => entry.kind === "player" && entry.price !== 0)!;
  team = rows.find((entry) => entry.kind === "team")!;
  tonight = rows.filter((entry) => entry.kind === "player" && entry.price !== 0 && entry.date === row.date);
});

const flags = (hits: number, length: number) => Array.from({ length }, (_, index) => index < hits);

function withRuns(lastFive: boolean[], lastTen: boolean[] = [...flags(5, 5), ...lastFive], base: LeaderRow = row): LeaderRow {
  return { ...base, lastFive, lastTen };
}

describe("leaderStandOuts", () => {
  it("names the prop, the run and the record in the board's window", () => {
    expect(leaderStandOuts([withRuns(flags(5, 5), flags(7, 10))], "l10", links)).toEqual([
      {
        id: row.id,
        tone: "good",
        subject: row.name,
        figure: "5/5",
        text: `${row.propLabel} · 5 of 5 last 5 · 7 of 10 last 10`,
        href: links.player(row.target.kind === "player" ? row.target.playerId : "", row.target.kind === "player" ? row.target.stat : undefined),
        targets: [standOutTargets.leader(row.id)],
      },
    ]);
    expect(leaderStandOuts([withRuns(flags(5, 5))], "season", links)[0]!.text).toBe(`${row.propLabel} · 5 of 5 last 5 · ${row.hits} of ${row.sample} this season`);
  });

  it("calls out a run of three misses or more, the most misses first", () => {
    const cooling = { ...withRuns([true, false, false, true, false]), id: "cooling" };
    const cold = { ...withRuns([false, false, false, true, false]), id: "cold" };
    const steady = { ...withRuns([true, false, true, true, false]), id: "steady" };
    expect(leaderStandOuts([cooling, steady, cold], "l5", links).map((item) => [item.id, item.figure])).toEqual([
      ["cold", "1/5"],
      ["cooling", "2/5"],
    ]);
  });

  it("does not repeat the run when the board's window is the last five", () => {
    expect(leaderStandOuts([withRuns(flags(2, 5))], "l5", links)).toEqual([
      expect.objectContaining({ tone: "bad", figure: "2/5", text: `${row.propLabel} · 2 of 5 last 5` }),
    ]);
  });

  it("calls out a short window by its real length", () => {
    expect(leaderStandOuts([withRuns(flags(5, 5), flags(7, 7))], "l10", links)[0]!.text).toBe(`${row.propLabel} · 5 of 5 last 5 · 7 of 7 last 7`);
  });

  it("says nothing about a run that is mixed or shorter than five", () => {
    expect(leaderStandOuts([withRuns(flags(3, 5)), withRuns(flags(4, 4))], "l10", links)).toEqual([]);
  });

  it("links a player to their research on that stat and a team line to the game's lines", () => {
    const found = leaderStandOuts([withRuns(flags(5, 5)), { ...withRuns(flags(5, 5), undefined, team), id: "t" }], "l10", LINKS);
    if (row.target.kind !== "player" || team.target.kind !== "game") throw new Error("Unexpected leader targets");
    expect(found[0]!.href).toBe(`/nba/players/${row.target.playerId}?stat=${encodeURIComponent(row.target.stat)}`);
    expect(found[1]!.href).toBe(`/nba/games/${team.target.gameId}/odds`);
  });

  it("follows Studio's board: only the rows on screen, within the cap", () => {
    const board = rankStudioLeaders(filterStudioLeaders(tonight, { date: row.date, gameId: null, market: "PTS", gradeA: false }), "l10");
    const found = leaderStandOuts(board, "l10", links);
    expect(found.every((item) => board.some((entry) => entry.id === item.id))).toBe(true);
    expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
  });

  it("follows Classic's board for every category and sample", () => {
    for (const filter of LEADER_FILTERS) {
      for (const window of LEADER_WINDOWS) {
        const board = selectLeaders(rankLeaders(rows, window), filter).map(({ row: entry }) => entry);
        const found = leaderStandOuts(board, window, LINKS);
        expect(found.every((item) => board.some((entry) => entry.id === item.id))).toBe(true);
        expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
        expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
      }
    }
  });
});
