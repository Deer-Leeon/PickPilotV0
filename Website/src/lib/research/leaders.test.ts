import { beforeAll, describe, expect, it } from "vitest";
import { getLeaders, getPlayerResearch } from "@/data/repository";
import type { LeaderRow } from "@/data/types";
import { leaderWindowRecord } from "./leaders";
import { getStatValue } from "./stats";

let rows: LeaderRow[];

beforeAll(async () => {
  rows = await getLeaders("nba");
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
