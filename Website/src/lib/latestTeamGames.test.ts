import { describe, expect, it } from "vitest";
import { latestTeamGames, type TeamGame } from "./latestTeamGames";

function game(id: string, date: string, status: TeamGame["status"], away: string, home: string, startsAt = `${date}T00:00:00Z`): TeamGame {
  return { id, date, startsAt, status, away: { team: { id: away } }, home: { team: { id: home } } };
}

describe("latest team games", () => {
  it("keeps each club's newest final and drops a game that has not finished", () => {
    const games = [
      game("early", "2026-12-10", "final", "BOS", "NYK"),
      game("bos", "2026-12-13", "final", "BOS", "MIA"),
      game("nyk", "2026-12-14", "final", "CHI", "NYK"),
      game("later", "2026-12-16", "scheduled", "BOS", "NYK"),
      game("off", "2026-12-15", "postponed", "MIA", "CHI"),
    ];
    expect(latestTeamGames(games).map((item) => item.id)).toEqual(["bos", "nyk"]);
  });

  it("counts one game for both clubs when it is the latest for each", () => {
    const games = [game("only", "2026-12-13", "final", "BOS", "NYK")];
    expect(latestTeamGames(games)).toEqual(games);
  });
});
