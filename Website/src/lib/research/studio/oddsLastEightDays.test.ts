import { describe, expect, it } from "vitest";
import type { MockupLastFiveGame } from "./mockupLastFive";
import { oddsLastEightDays } from "./oddsLastEightDays";
import type { RestDay } from "./teamRest";

function day(date: string, played: boolean): RestDay {
  return { date, played, opponent: played ? { abbr: "BOS", logoKey: "bos" } : null };
}

function game(partial: Partial<MockupLastFiveGame> & Pick<MockupLastFiveGame, "id" | "date">): MockupLastFiveGame {
  return {
    opponentId: "bos",
    opponentAbbr: "BOS",
    opponentLogoKey: "bos",
    atHome: true,
    score: 110,
    opponentScore: 100,
    result: "win",
    spread: -3.5,
    mark: "hit",
    ...partial,
  };
}

const window: RestDay[] = [
  day("2026-12-12", true),
  day("2026-12-13", false),
  day("2026-12-14", true),
  day("2026-12-15", false),
  day("2026-12-16", true),
  day("2026-12-17", false),
  day("2026-12-18", true),
  day("2026-12-19", false),
];

describe("oddsLastEightDays", () => {
  it("lists the eight dates newest first, with a game or a day off", () => {
    const rows = oddsLastEightDays(window, [
      game({ id: "g18", date: "2026-12-18", result: "win" }),
      game({ id: "g16", date: "2026-12-16", result: "loss", score: 98, opponentScore: 104 }),
      game({ id: "g14", date: "2026-12-14" }),
      game({ id: "g12", date: "2026-12-12" }),
      game({ id: "older", date: "2026-12-10" }),
    ]);
    expect(rows.map((row) => row.date)).toEqual([
      "2026-12-19",
      "2026-12-18",
      "2026-12-17",
      "2026-12-16",
      "2026-12-15",
      "2026-12-14",
      "2026-12-13",
      "2026-12-12",
    ]);
    expect(rows.map((row) => row.game?.id ?? null)).toEqual([null, "g18", null, "g16", null, "g14", null, "g12"]);
    expect(rows[3]?.game?.score).toBe(98);
    expect(rows.some((row) => row.game?.id === "older")).toBe(false);
  });

  it("leaves a played day without a saved score as a blank game, not a zero", () => {
    const rows = oddsLastEightDays([day("2026-12-18", true)], []);
    expect(rows).toEqual([{ date: "2026-12-18", game: null }]);
  });
});
