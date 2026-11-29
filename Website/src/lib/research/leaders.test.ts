import { beforeAll, describe, expect, it } from "vitest";
import { getLeaders, getPlayerResearch } from "@/data/repository";
import type { LeaderRow } from "@/data/types";
import { LEADERS_LIMIT, LEADER_FILTERS, MAX_ROWS_PER_NAME, bestPerPlayer, leaderWindowEdge, leaderWindowRecord, rankLeaders, selectLeaders } from "./leaders";
import { getStatValue } from "./stats";

let rows: LeaderRow[];

beforeAll(async () => {
  rows = await getLeaders("nba");
});

describe("selectLeaders", () => {
  it("ranks from 1 and never returns more than the limit", () => {
    for (const filter of LEADER_FILTERS) {
      const leaders = selectLeaders(rows, filter);
      expect(leaders.length).toBeGreaterThan(0);
      expect(leaders.length).toBeLessThanOrEqual(LEADERS_LIMIT);
      expect(leaders.map((leader) => leader.rank)).toEqual(leaders.map((_, index) => index + 1));
    }
  });

  it("keeps the best-first order it was given", () => {
    const rates = selectLeaders(rows, "ALL").map(({ row }) => row.hits / row.sample);
    expect(rates).toEqual([...rates].sort((a, b) => b - a));
  });

  it("only returns the chosen category", () => {
    expect(selectLeaders(rows, "REB").every(({ row }) => row.category === "REB")).toBe(true);
    expect(selectLeaders(rows, "TEAM").every(({ row }) => row.kind === "team")).toBe(true);
  });

  it("caps how often one name appears in the mixed board", () => {
    const counts = new Map<string, number>();
    for (const { row } of selectLeaders(rows, "ALL")) counts.set(row.name, (counts.get(row.name) ?? 0) + 1);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(MAX_ROWS_PER_NAME);
  });
});

describe("leaderWindowRecord", () => {
  it("counts the stored season, last five, and last ten, and drops an empty window", () => {
    const sample = {
      ...rows[0]!,
      hits: 9,
      sample: 11,
      lastFive: [true, true, false, true, false],
      lastTen: [true, false, true, true, false, true, true, false, true, false],
    };
    expect(leaderWindowRecord(sample, "season")).toEqual({ hits: 9, sample: 11 });
    expect(leaderWindowRecord(sample, "l5")).toEqual({ hits: 3, sample: 5 });
    expect(leaderWindowRecord(sample, "l10")).toEqual({ hits: 6, sample: 10 });
    expect(leaderWindowRecord({ ...sample, lastFive: [] }, "l5")).toBeNull();
    const ranked = rankLeaders([
      { ...sample, id: "low", hits: 1, sample: 10 },
      { ...sample, id: "high", hits: 8, sample: 10 },
    ], "season");
    expect(ranked.map((row) => row.id)).toEqual(["high", "low"]);
  });

  it("keeps one edge per player and every team line", () => {
    const player = rows.find((row) => row.target.kind === "player");
    const team = rows.find((row) => row.kind === "team");
    if (!player || player.target.kind !== "player" || !team) throw new Error("Need a player and a team line");
    const second = { ...player, id: `${player.id}:again`, propLabel: "second" };
    const kept = bestPerPlayer([player, second, team, { ...team, id: `${team.id}:b` }]);
    expect(kept.map((row) => row.id)).toEqual([player.id, team.id, `${team.id}:b`]);
  });

  it("subtracts the line from the stored window mean", () => {
    const sample = { ...rows[0]!, line: 14, averages: { season: 17, l5: 13, l10: null } };
    expect(leaderWindowEdge(sample, "season")).toEqual({ average: 17, delta: 3 });
    expect(leaderWindowEdge(sample, "l5")?.delta).toBe(-1);
    expect(leaderWindowEdge(sample, "l10")).toBeNull();
    expect(leaderWindowEdge({ ...sample, averages: null }, "season")).toBeNull();
  });

  it("keeps the last five as the end of the last ten", () => {
    for (const row of rows) expect(row.lastTen.slice(-row.lastFive.length)).toEqual(row.lastFive);
  });
});

describe("leader rows", () => {
  it("agree with the game log shown on the player page", async () => {
    const leader = rows.find((row) => row.target.kind === "player");
    if (!leader || leader.target.kind !== "player") throw new Error("No player leader found");
    const { playerId, stat } = leader.target;

    const research = await getPlayerResearch("nba", playerId);
    const prop = research?.props.find((candidate) => candidate.stat === stat);
    if (!research || !prop) throw new Error("Leader points at a missing prop");

    const hits = research.gameLog.filter((game) => getStatValue(game, stat) > prop.line).length;
    expect(leader.hits).toBe(hits);
    expect(leader.sample).toBe(research.gameLog.length);
  });
});
