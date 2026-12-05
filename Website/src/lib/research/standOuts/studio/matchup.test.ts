import { beforeAll, describe, expect, it } from "vitest";
import { getGameLines, getSlatePlayers } from "@/data/repository";
import type { GameLines, GameRosters, SlateGamePlayers } from "@/data/types";
import { studioLinks } from "@/lib/routes";
import { FIGURE_MAX_LENGTH, STAND_OUT_LIMIT } from "../standOut";
import { standOutTargets } from "../targets";
import { studioMatchupStandOuts, studioMatchupViews } from "./matchup";

const links = studioLinks("nba");
let nykBos: SlateGamePlayers;
let lines: GameLines;

beforeAll(async () => {
  nykBos = (await getSlatePlayers("nba")).find(({ game }) => game.id === "nyk-bos")!;
  lines = (await getGameLines("nba", "nyk-bos"))!;
});

describe("studioMatchupStandOuts", () => {
  const run = (rosters: GameRosters, withLines: GameLines | null = lines) =>
    studioMatchupStandOuts({ game: nykBos.game, rosters, lines: withLines, window: "season", stat: "PTS", links });

  it("points line records at their offer on the page and does not link away", () => {
    const record = (wins: number, losses: number) => ({ ...lines.derivatives[0]!.trend, wins, losses });
    const strong: GameLines = { ...lines, derivatives: lines.derivatives.map((offer, index) => ({ ...offer, trend: index === 0 ? record(10, 2) : record(6, 6) })) };
    const quiet: GameRosters = { ...nykBos.rosters, away: { ...nykBos.rosters.away, starters: [], bench: [], injuries: [] }, home: { ...nykBos.rosters.home, starters: [], bench: [], injuries: [] } };
    const found = run(quiet, { ...strong, spread: [], total: [], moneyline: [] });
    expect(found).toEqual([
      expect.objectContaining({ subject: lines.derivatives[0]!.title, figure: "83%", text: "covered in 10 of 12 games this season", href: null, targets: [standOutTargets.offer(lines.derivatives[0]!.id), expect.any(String)] }),
    ]);
  });

  it("stays within the cap for every sample and stat, with figures that fit", () => {
    for (const window of ["l3", "l5", "l10", "l20", "season", "h2h", "prior"] as const) {
      for (const stat of ["PTS", "REB", "AST", "PRA"] as const) {
        const found = studioMatchupStandOuts({ game: nykBos.game, rosters: nykBos.rosters, lines, window, stat, links });
        expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
        expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
        expect(found.every((item) => item.figure === null || item.figure.length <= FIGURE_MAX_LENGTH)).toBe(true);
        // Every percentage names its sample.
        expect(found.filter((item) => item.figure?.endsWith("%")).every((item) => / of \d+ (games|this season)/.test(item.text))).toBe(true);
      }
    }
  });

  it("says nothing about lines that are not posted", () => {
    const quiet: GameRosters = { ...nykBos.rosters, away: { ...nykBos.rosters.away, starters: [], bench: [], injuries: [] }, home: { ...nykBos.rosters.home, starters: [], bench: [], injuries: [] } };
    expect(run(quiet, null)).toEqual([]);
  });
});

describe("studioMatchupViews", () => {
  it("matches studioMatchupStandOuts and shares every finding that does not depend on the view", () => {
    const view = studioMatchupViews({ game: nykBos.game, rosters: nykBos.rosters, lines, links });
    const season = view("season", "PTS");
    const recent = view("l3", "REB");
    expect(season).toEqual(studioMatchupStandOuts({ game: nykBos.game, rosters: nykBos.rosters, lines, window: "season", stat: "PTS", links }));
    const shared = season.filter((item) => !item.id.startsWith("form:"));
    expect(shared.length).toBeGreaterThan(0);
    for (const item of shared) {
      const again = recent.find((other) => other.id === item.id);
      if (again) expect(again).toBe(item);
    }
  });
});
