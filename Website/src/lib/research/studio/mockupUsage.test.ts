import { describe, expect, it } from "vitest";
import type { Team } from "@/data/types";
import type { CastLine } from "./mockupCast";
import { usageClub } from "./mockupUsage";

const team: Team = { id: "cbb-2250", leagueId: "cbb", abbr: "GONZ", city: "Gonzaga", nickname: "Bulldogs", fullName: "Gonzaga Bulldogs", color: "#002967", logoKey: "cbb:2250", venue: null };

function line(id: string, date: string, pts: number, fga: number | null, club = "GONZ"): CastLine {
  return { id, name: id, team: club, position: "G", date, pts, reb: 1, ast: 1, fg3m: 0, fga };
}

describe("usageClub", () => {
  it("counts the club's games as distinct dates and sums each player's attempts", () => {
    const club = usageClub(team, [line("ann", "2026-11-01", 20, 15), line("ben", "2026-11-01", 8, 6), line("ann", "2026-11-04", 10, 9), line("cam", "2026-11-04", 30, 22, "MSU")]);
    expect(club.games).toBe(2);
    expect(club.mates.map((mate) => [mate.id, mate.fga])).toEqual([
      ["ann", 24],
      ["ben", 6],
    ]);
  });

  it("has no mates and no games when nothing was saved", () => {
    expect(usageClub(team, [])).toEqual({ team, mates: [], games: 0 });
  });
});
