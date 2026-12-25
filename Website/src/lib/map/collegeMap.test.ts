import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import { projectArena, projectCoords } from "./projection";
import { collegeArenaNodes, collegeFlightArcs, collegeGameSite, collegeStatePaints, collegeTrip } from "./collegeMap";
import { cbbCampus, cbbCity } from "@/lib/cbbPlaces";

function club(id: string, abbr: string, color = "#00539b"): Team {
  return {
    id: `cbb-${id}`,
    leagueId: "cbb",
    abbr,
    city: abbr,
    nickname: abbr,
    fullName: abbr,
    color,
    logoKey: `cbb:${id}`,
    venue: null,
  };
}

function game(partial: Partial<Game> & Pick<Game, "id" | "away" | "home">): Game {
  return {
    leagueId: "cbb",
    date: "2026-11-02",
    startsAt: "2026-11-02T23:30:00Z",
    status: "final",
    network: "",
    venue: { name: "Campus", city: "Campus" },
    markets: null,
    ...partial,
  };
}

const duke = club("150", "DUKE");
const army = club("349", "ARMY", "#000000");
const florida = club("57", "FLA", "#0021a5");
const miami = club("2390", "MIA", "#f47423");
const houston = club("248", "HOU", "#c8102e");

describe("college map placement", () => {
  it("does not plot a college abbreviation on an NBA arena", () => {
    expect(projectArena("HOU")).not.toBeNull();
    expect(projectArena("MIA")).not.toBeNull();
    const site = collegeGameSite(
      game({
        id: "cbb-1-cbb-248",
        away: { team: army, record: { wins: 0, losses: 0 } },
        home: { team: houston, record: { wins: 0, losses: 0 } },
        venue: { name: "Fertitta Center", city: "Houston", state: "TX" },
        neutral: false,
      }),
    );
    const nba = projectArena("HOU")!;
    const college = projectCoords(site!.coords)!;
    expect(Math.hypot(college.x - nba.x, college.y - nba.y)).toBeGreaterThan(0);
  });

  it("sends a home game to the home campus", () => {
    const night = game({
      id: "cbb-349-cbb-150",
      away: { team: army, record: { wins: 0, losses: 0 } },
      home: { team: duke, record: { wins: 0, losses: 0 } },
      venue: { name: "Cameron Indoor Stadium", city: "Durham", state: "NC" },
      neutral: false,
    });
    expect(collegeGameSite(night)?.coords).toEqual(cbbCampus("150")!.coords);
    const trip = collegeTrip(night)!;
    expect(trip.from.coords).toEqual(cbbCampus("349")!.coords);
    expect(trip.to.coords).toEqual(cbbCampus("150")!.coords);
    expect(collegeFlightArcs([night])).toHaveLength(1);
  });

  it("sends a neutral game to the saved venue, not the home campus", () => {
    const night = game({
      id: "cbb-2390-cbb-57",
      away: { team: miami, record: { wins: 0, losses: 0 } },
      home: { team: florida, record: { wins: 0, losses: 0 } },
      venue: { name: "Benchmark International Arena", city: "Tampa", state: "FL" },
      neutral: true,
    });
    expect(collegeGameSite(night)?.coords).toEqual(cbbCity("Tampa", "FL")!.coords);
    expect(collegeGameSite(night)?.coords).not.toEqual(cbbCampus("57")!.coords);
    const nodes = collegeArenaNodes([night]);
    expect(nodes.some((node) => node.id === "cbb-2390")).toBe(true);
    expect(nodes.some((node) => node.id === "cbb-57")).toBe(true);
    expect(nodes.some((node) => node.home && node.id === "venue:cbb-2390-cbb-57")).toBe(true);
    expect(collegeFlightArcs([night])).toHaveLength(1);
  });

  it("draws no flight for a neutral game with no saved venue", () => {
    const night = game({
      id: "cbb-2390-cbb-57",
      away: { team: miami, record: { wins: 0, losses: 0 } },
      home: { team: florida, record: { wins: 0, losses: 0 } },
      venue: { name: "Florida", city: "Florida" },
      neutral: true,
    });
    expect(collegeGameSite(night)).toBeNull();
    expect(collegeFlightArcs([night])).toEqual([]);
  });

  it("paints only the chosen game, and draws only clubs playing tonight", () => {
    const home = game({
      id: "cbb-349-cbb-150",
      away: { team: army, record: { wins: 0, losses: 0 } },
      home: { team: duke, record: { wins: 0, losses: 0 } },
      venue: { name: "Cameron Indoor Stadium", city: "Durham", state: "NC" },
      neutral: false,
    });
    const other = game({
      id: "cbb-2390-cbb-57",
      away: { team: miami, record: { wins: 0, losses: 0 } },
      home: { team: florida, record: { wins: 0, losses: 0 } },
      venue: { name: "Benchmark International Arena", city: "Tampa", state: "FL" },
      neutral: true,
    });
    expect(collegeStatePaints([home, other], null)).toEqual([]);
    expect(collegeStatePaints([home, other], home.id).map((paint) => paint.code).sort()).toEqual(["NC", "NY"]);
    const nodes = collegeArenaNodes([home, other]);
    expect(nodes.every((node) => node.active)).toBe(true);
    expect(nodes.some((node) => node.id === "cbb-150" && node.home)).toBe(true);
  });
});
