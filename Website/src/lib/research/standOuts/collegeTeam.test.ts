import { describe, expect, it } from "vitest";
import type { Team } from "@/data/types";
import { collegeTeamStandOuts } from "./collegeTeam";
import { standOutTargets } from "./targets";

const TEAM: Team = {
  id: "cbb-41",
  leagueId: "cbb",
  abbr: "CONN",
  city: "UConn",
  nickname: "UConn",
  fullName: "UConn Huskies",
  color: "#000E2F",
  logoKey: null,
  venue: { name: "Arena", city: "Town" },
};

function view(rank: number | null, wins: number, losses: number) {
  return {
    rank,
    top25: {
      team: TEAM,
      tiles: {
        top25: wins + losses === 0 ? null : { wins, losses },
        unranked: null,
        overall: null,
        bestWin: null,
      },
      games: [],
    },
  };
}

describe("collegeTeamStandOuts", () => {
  it("calls out the hero rank and a Top 25 record with five games", () => {
    const found = collegeTeamStandOuts(view(16, 2, 3));
    expect(found.find((item) => item.id === "rank:cbb-41")).toMatchObject({
      figure: "#16",
      targets: [standOutTargets.hero],
    });
    expect(found.find((item) => item.id === "top25:cbb-41")).toMatchObject({
      tone: "bad",
      text: "Won 2 of 5 this season vs Top 25",
      targets: [standOutTargets.top25],
    });
  });

  it("leaves a four-game Top 25 sample and an unranked club out", () => {
    expect(collegeTeamStandOuts(view(null, 4, 0))).toEqual([]);
  });
});
