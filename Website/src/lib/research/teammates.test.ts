import { describe, expect, it } from "vitest";
import type { BoardPlayer, Game, GameRosters, InjuryReportEntry, Player, PlayerResearch } from "@/data/types";
import { filterTeammates, teammatePlayed, teammateSat } from "./teammates";

const club = { id: "bos", leagueId: "nba" as const, abbr: "BOS", city: "Boston", nickname: "Celtics", fullName: "Boston Celtics", color: "#007A33", logoKey: "1", venue: null };
const foe = { ...club, id: "mia", abbr: "MIA", city: "Miami", nickname: "Heat", fullName: "Miami Heat" };

function person(id: string, name: string): Player {
  return { id, leagueId: "nba", teamId: club.id, name, position: "G", matchupPosition: "SG", positionGroup: "guards", role: "bench", depthOrder: 1, headshotKey: null };
}

function injury(id: string, playerId: string, name: string, status: InjuryReportEntry["status"], note = "Knee"): InjuryReportEntry {
  return { id, teamId: club.id, playerId, playerName: name, position: "G", status, injury: note, impactNote: null, headshotKey: null, minutes: 20, points: 8, averagesSeason: 2026, withoutHim: null };
}

const game: Game = {
  id: "mia-bos",
  leagueId: "nba",
  date: "2026-12-25",
  startsAt: "2026-12-25T19:30:00.000Z",
  status: "scheduled",
  network: "",
  venue: { name: "TD Garden", city: "Boston, MA" },
  away: { team: foe, record: { wins: 1, losses: 1 }, score: null },
  home: { team: club, record: { wins: 1, losses: 1 }, score: null },
  markets: null,
};

function seat(player: Player): BoardPlayer {
  return { player, featuredProp: null, featuredHits: null };
}

function research(rosters: GameRosters<BoardPlayer>): Pick<PlayerResearch, "game" | "rosters" | "isHome" | "player"> {
  return { game, rosters, isHome: true, player: person("jayson-tatum", "Jayson Tatum") };
}

describe("filterTeammates", () => {
  it("lists the rotation, including a teammate out tonight the lineup left out, and skips the G League", () => {
    const white = person("derrick-white", "Derrick White");
    const williams = person("amari-williams", "Amari Williams");
    const callup = person("callup", "Two Way");
    const rosters: GameRosters<BoardPlayer> = {
      gameId: game.id,
      lineupStatus: "projected",
      away: { team: foe, starters: [], bench: [], injuries: [] },
      home: {
        team: club,
        starters: [seat(person("jayson-tatum", "Jayson Tatum"))],
        bench: [seat(white)],
        injuries: [
          injury("inj-w", williams.id, williams.name, "OUT"),
          injury("inj-g", callup.id, callup.name, "OUT", "G League - Two-Way (2026-12-25, MIA@BOS)."),
        ],
      },
    };
    const listed = filterTeammates(research(rosters));
    expect(listed.map((mate) => mate.id)).toEqual(["derrick-white", "amari-williams"]);
    expect(listed.find((mate) => mate.id === "amari-williams")?.injury?.status).toBe("OUT");
  });
});

describe("teammate sides", () => {
  it("reads packed With and Without, and treats a missing With list as not out", () => {
    expect(teammateSat({ teammatesOut: ["derrick-white"] }, "derrick-white")).toBe(true);
    expect(teammatePlayed({ teammatesOut: [], teammatesWith: ["derrick-white"] }, "derrick-white")).toBe(true);
    expect(teammatePlayed({ teammatesOut: [], teammatesWith: [] }, "derrick-white")).toBe(false);
    expect(teammatePlayed({ teammatesOut: [] }, "derrick-white")).toBe(true);
  });
});
