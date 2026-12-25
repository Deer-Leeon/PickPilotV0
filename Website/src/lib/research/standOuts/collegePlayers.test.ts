import { describe, expect, it } from "vitest";
import type { CollegePlayerLogGame, CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";
import { collegePlayerStandOuts } from "./collegePlayers";

const player: CollegeRosterPlayer = {
  id: "cbb-4711255",
  name: "Jeremy Fears Jr.",
  position: "G",
  teamId: "cbb-127",
  headshotKey: null,
};

function game(date: string, pts: number): CollegePlayerLogGame {
  return {
    id: date,
    date,
    opponentAbbr: "OU",
    isHome: true,
    min: 30,
    pts,
    reb: 4,
    ast: 5,
    fg3m: 1,
    fgm: 4,
    fga: 9,
    starter: true,
  };
}

describe("collegePlayerStandOuts", () => {
  it("calls a last-five scoring swing once both samples have five games", () => {
    const log = [
      game("2026-11-02", 10),
      game("2026-11-05", 10),
      game("2026-11-08", 10),
      game("2026-11-11", 10),
      game("2026-11-14", 10),
      game("2026-11-17", 20),
      game("2026-11-20", 20),
      game("2026-11-23", 20),
      game("2026-11-26", 20),
      game("2026-11-29", 20),
    ];
    const found = collegePlayerStandOuts(player, log);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      tone: "good",
      subject: "Jeremy Fears Jr.",
      figure: "+5.0",
      targets: ["averages", "log", "hero"],
    });
    expect(found[0]?.text).toContain("last 5");
    expect(found[0]?.text).toContain("this season");
  });

  it("leaves a short sample and a flat swing unsaid", () => {
    expect(collegePlayerStandOuts(player, [game("2026-11-02", 20), game("2026-11-05", 20)])).toEqual([]);
    const flat = [1, 2, 3, 4, 5, 6].map((day) => game(`2026-11-0${day}`, 12));
    expect(collegePlayerStandOuts(player, flat)).toEqual([]);
  });
});
