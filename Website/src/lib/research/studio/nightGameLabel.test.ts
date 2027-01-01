import { describe, expect, it } from "vitest";
import type { GameStatus } from "@/data/types";
import { SAMPLE_GAME } from "@/lib/research/knownGame";
import { nightGames, type MockupNightGame } from "./mockupNight";
import { nightGameChipDetail, nightGameDetail, nightGameName, nightGameOpenLabel, nightGameScore } from "./nightGameLabel";

function game(status: GameStatus, away: number | null = null, home: number | null = null): MockupNightGame {
  return nightGames(SAMPLE_GAME.date, [{ ...SAMPLE_GAME, status, away: { ...SAMPLE_GAME.away, score: away }, home: { ...SAMPLE_GAME.home, score: home } }])[0]!;
}

describe("night game labels", () => {
  it("gives a score only when both sides have one", () => {
    expect(nightGameScore(game("final", 101, 99))).toBe("101–99");
    expect(nightGameScore(game("final", 101, null))).toBeNull();
    expect(nightGameScore(game("scheduled", 0, 0))).toBeNull();
  });

  it("writes the status and score, or the tip", () => {
    expect(nightGameDetail(game("scheduled"))).toBe("7:30 PM ET");
    expect(nightGameDetail(game("final", 101, 99))).toBe("Final 101–99");
    expect(nightGameDetail(game("final"))).toBe("Final");
    expect(nightGameDetail(game("live", 50, 48))).toBe("Live 50–48");
    expect(nightGameDetail(game("live"))).toBe("Live");
    expect(nightGameDetail(game("postponed"))).toBe("Postponed");
  });

  it("shortens the line under a chip", () => {
    expect(nightGameChipDetail(game("scheduled"))).toBe("7:30 PM");
    expect(nightGameChipDetail(game("final", 101, 99))).toBe("101–99");
    expect(nightGameChipDetail(game("final"))).toBe("Final");
    expect(nightGameChipDetail(game("live"))).toBe("Live");
    expect(nightGameChipDetail(game("postponed"))).toBe("Postponed");
  });

  it("names both clubs in full", () => {
    const name = `${SAMPLE_GAME.away.team.fullName} at ${SAMPLE_GAME.home.team.fullName}`;
    expect(nightGameName(game("final"))).toBe(name);
    expect(nightGameOpenLabel(game("final"))).toBe(`Open ${name}, Final`);
    const neutral = { ...game("final"), neutral: true as const, away: { ...game("final").away, rank: 4 } };
    expect(nightGameName(neutral)).toBe(`4 ${SAMPLE_GAME.away.team.fullName} vs ${SAMPLE_GAME.home.team.fullName}, Neutral`);
  });
});
