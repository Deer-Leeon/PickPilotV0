import { beforeAll, describe, expect, it } from "vitest";
import { classicLinks } from "@/lib/routes";
import { getGamePlayers } from "@/data/repository";
import type { GameRosters, RotationPlayer } from "@/data/types";
import { formStandOuts, lineupStandOuts } from "./lineups";
import { STAND_OUT_LIMIT } from "./standOut";

const LINKS = classicLinks("nba");

let rosters: GameRosters;
let players: RotationPlayer[];

beforeAll(async () => {
  rosters = (await getGamePlayers("nba", "nyk-bos"))!;
  players = [...rosters.away.starters, ...rosters.home.starters];
});

/** A real player with the scoring averages a test needs. */
function scoring(entry: RotationPlayer, l3: number, l5: number, season: number): RotationPlayer {
  const line = (pts: number) => ({ pts, reb: 5, ast: 5 });
  return { ...entry, averages: { l3: line(l3), l5: line(l5), season: line(season) } };
}

describe("formStandOuts", () => {
  it("calls a player hot or cold against the season, biggest swing first", () => {
    const found = formStandOuts([scoring(players[0], 20, 24, 20), scoring(players[1], 20, 12, 20), scoring(players[2], 20, 21, 20)], "l5", "PTS", LINKS);
    expect(found.map((item) => [item.subject, item.tone])).toEqual([
      [players[1].player.name, "bad"],
      [players[0].player.name, "good"],
    ]);
    expect(found[0]).toMatchObject({ figure: "-8.0", text: "12.0 PTS last 5 · 20.0 this season" });
    expect(found[1]).toMatchObject({ figure: "+4.0", text: "24.0 PTS last 5 · 20.0 this season" });
    expect(found[0].targets).toEqual([`player:${players[1].player.id}`, `team:${players[1].player.teamId}`]);
    expect(found[0].href).toBe(`/nba/players/${players[1].player.id}`);
  });

  it("compares last 10 with the season, and stays quiet on a head-to-head sample of two games", () => {
    const entry = scoring(players[0], 20, 20, 20);
    entry.samples = {
      ...entry.samples,
      l10: { averages: { pts: 30, reb: 5, ast: 5 }, games: 10 },
      h2h: { averages: { pts: 40, reb: 5, ast: 5 }, games: 2 },
    };
    expect(formStandOuts([entry], "l10", "PTS", LINKS)[0]).toMatchObject({ figure: "+10.0", text: "30.0 PTS last 10 · 20.0 this season" });
    expect(formStandOuts([entry], "h2h", "PTS", LINKS)).toEqual([]);
  });

  it("measures form over the window on screen, and over the last five for the season window", () => {
    const entry = scoring(players[0], 30, 20, 20);
    expect(formStandOuts([entry], "l3", "PTS", LINKS)).toHaveLength(1);
    expect(formStandOuts([entry], "l3", "PTS", LINKS)[0].text).toContain("last 3");
    expect(formStandOuts([entry], "l5", "PTS", LINKS)).toEqual([]);
    expect(formStandOuts([entry], "season", "PTS", LINKS)).toEqual([]);
  });

  it("measures form on the stat it is given", () => {
    const entry = scoring(players[0], 30, 20, 20);
    // PRA adds the rebounds and assists, which stay level, so the same swing is smaller against the season.
    expect(formStandOuts([entry], "l3", "PRA", LINKS)[0]).toMatchObject({ figure: "+10.0", text: "40.0 PRA last 3 · 30.0 this season" });
  });

  it("does not treat a player with no games as averaging zero", () => {
    expect(formStandOuts([scoring(players[0], 0, 0, 0)], "l5", "PTS", LINKS)).toEqual([]);
  });
});

describe("lineupStandOuts", () => {
  it("stays within the limit, lists each finding once and links each to a player or to the Injuries tab", () => {
    for (const window of ["l3", "l5", "season"] as const) {
      const found = lineupStandOuts(rosters, window, LINKS);
      expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
      expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
      expect(new Set(found.map((item) => item.id)).size).toBe(found.length);
      for (const item of found) expect(item.href).toMatch(/^\/nba\/(players\/|games\/nyk-bos\/injuries$)/);
    }
  });

  it("calls out a player ruled out, pointing at their injury chip and linking to the Injuries tab", () => {
    const out = [...rosters.away.injuries, ...rosters.home.injuries].filter((entry) => entry.status === "OUT");
    expect(out.length).toBeGreaterThan(0);
    const found = lineupStandOuts(rosters, "season", LINKS);
    const ruledOut = found.filter((item) => item.figure === "OUT");
    expect(ruledOut.length).toBeGreaterThan(0);
    for (const item of ruledOut) {
      const entry = out.find((candidate) => candidate.id === item.id)!;
      expect(item).toMatchObject({ tone: "bad", subject: entry.playerName, href: "/nba/games/nyk-bos/injuries" });
      expect(item.targets).toEqual([`injury:${entry.id}`, `team:${entry.teamId}`]);
    }
  });

  it("leaves out a player who is only doubtful or questionable", () => {
    const doubtful = (roster: GameRosters["away"]) => ({
      ...roster,
      injuries: roster.injuries.map((entry) => ({ ...entry, status: entry.status === "OUT" ? ("DOUBTFUL" as const) : entry.status })),
    });
    const found = lineupStandOuts({ ...rosters, away: doubtful(rosters.away), home: doubtful(rosters.home) }, "season", LINKS);
    expect(found.some((item) => item.href?.includes("/injuries"))).toBe(false);
  });

  it("includes the bench, which the page reveals before lighting a row", () => {
    const bench = [...rosters.away.bench, ...rosters.home.bench].map(({ player }) => `player:${player.id}`);
    const all = ["l3", "l5", "season"].flatMap((window) => lineupStandOuts(rosters, window as "l3" | "l5" | "season", LINKS));
    expect(all.some((item) => bench.includes(item.targets[0]))).toBe(true);
  });
});
