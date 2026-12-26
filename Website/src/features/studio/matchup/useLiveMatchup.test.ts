import { describe, expect, it } from "vitest";
import type { Game } from "@/data/types";
import { applyLiveNight } from "./useLiveMatchup";

function game(id: string, status: Game["status"], scores: [number | null, number | null]): Game {
  const [away, home] = id.split("-") as [string, string];
  const team = (abbr: string) => ({ id: abbr, leagueId: "nba" as const, abbr: abbr.toUpperCase(), city: abbr, nickname: abbr, fullName: abbr, color: "#000", logoKey: abbr, venue: null });
  return {
    id,
    leagueId: "nba",
    date: "2026-12-25",
    startsAt: "2026-12-25T00:30:00.000Z",
    status,
    network: "",
    venue: { name: "", city: "" },
    away: { team: team(away), record: { wins: 0, losses: 0 }, score: scores[0] },
    home: { team: team(home), record: { wins: 0, losses: 0 }, score: scores[1] },
    markets: null,
  };
}

describe("applyLiveNight", () => {
  it("writes a live score and a final, and leaves an unchanged night as it was", () => {
    const games = [game("mia-bos", "live", [20, 30]), game("sas-nyk", "final", [93, 91])];
    const same = applyLiveNight(games, [
      { id: "mia-bos", status: "live", awayScore: 20, homeScore: 30 },
      { id: "sas-nyk", status: "final", awayScore: 93, homeScore: 91 },
    ]);
    expect(same).toBe(games);
    const next = applyLiveNight(games, [
      { id: "mia-bos", status: "live", awayScore: 24, homeScore: 37 },
      { id: "sas-nyk", status: "final", awayScore: 93, homeScore: 91 },
    ]);
    expect(next[0]?.away.score).toBe(24);
    expect(next[0]?.home.score).toBe(37);
    expect(next[0]?.status).toBe("live");
    expect(next[1]).toBe(games[1]);
  });

  it("turns a scheduled game live when the published night says so", () => {
    const games = [game("den-gsw", "scheduled", [null, null])];
    const next = applyLiveNight(games, [{ id: "den-gsw", status: "live", awayScore: 0, homeScore: 0 }]);
    expect(next[0]?.status).toBe("live");
    expect(next[0]?.away.score).toBe(0);
    expect(next[0]?.home.score).toBe(0);
  });

  it("turns a live game final when the published night says so", () => {
    const games = [game("mia-bos", "live", [100, 98])];
    const next = applyLiveNight(games, [{ id: "mia-bos", status: "final", awayScore: 102, homeScore: 99 }]);
    expect(next[0]?.status).toBe("final");
    expect(next[0]?.away.score).toBe(102);
    expect(next[0]?.home.score).toBe(99);
  });
});
