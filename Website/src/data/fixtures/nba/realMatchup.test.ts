import { describe, expect, it } from "vitest";
import type { Game, Team } from "../../types";
import { buildRealMatchupSource, indexGoat, type GoatIndex } from "./realMatchup";
import type { SavedInjuryReport, SavedLineup, SavedLineupPlayer, SavedPlayerGame } from "./realGoat";
import { NBA_TEAMS } from "./teams";

const team = (abbr: string): Team => {
  const found = NBA_TEAMS.find((entry) => entry.abbr === abbr);
  if (!found) throw new Error(abbr);
  return found;
};

function game(status: Game["status"], date: string): Game {
  const away = team("BOS");
  const home = team("ATL");
  return {
    id: "bos-atl",
    leagueId: "nba",
    date,
    startsAt: `${date}T00:00:00.000Z`,
    status,
    network: "",
    venue: home.venue ?? { name: home.city, city: home.city },
    away: { team: away, record: { wins: 1, losses: 0 }, score: status === "final" ? 111 : null },
    home: { team: home, record: { wins: 0, losses: 1 }, score: status === "final" ? 97 : null },
    markets: null,
  };
}

function starter(id: number, position: string, name = position): SavedLineupPlayer {
  return { playerId: id, name, position, starter: true };
}

const FIVE = ["PG", "SG", "SF", "PF", "C"] as const;

function five(startId: number): SavedLineupPlayer[] {
  return FIVE.map((position, index) => starter(startId + index, position, `Player ${position}`));
}

function row(playerId: number, season: number, date: string, opponent: string, pts: number, min: number | null): SavedPlayerGame {
  return {
    season,
    date,
    away: "BOS",
    home: opponent,
    team: "BOS",
    playerId,
    name: "Jayson Tatum",
    position: "SF",
    min,
    pts,
    reb: 4,
    ast: 3,
    fgm: null,
    fga: null,
    fg3m: null,
    fg3a: null,
    ftm: null,
    fta: null,
    tov: null,
    pf: null,
  };
}

function index(lineups: SavedLineup[], logs: SavedPlayerGame[], report: SavedInjuryReport): GoatIndex {
  return indexGoat(lineups, logs, report);
}

describe("buildRealMatchupSource", () => {
  const lineup: SavedLineup = {
    date: "2026-12-08",
    away: "BOS",
    home: "ATL",
    source: "actual",
    lineupStatus: "confirmed",
    awayPlayers: five(1),
    homePlayers: five(11),
  };

  it("puts five starters in PG to C order", () => {
    const source = buildRealMatchupSource(game("final", "2026-12-08"), index([lineup], [], { savedAt: null, entries: [] }));
    expect(source.rosters.lineupStatus).toBe("confirmed");
    expect(source.lineupSource).toBe("actual");
    expect(source.rosters.away.starters.map((entry) => entry.player.matchupPosition)).toEqual([...FIVE]);
    expect(source.rosters.home.starters).toHaveLength(5);
    expect(source.rosters.away.starters[0]?.player.headshotKey).toBeNull();
    expect(source.rosters.away.starters[0]?.featuredProp).toBeNull();
  });

  it("fills the five slots when the feed names guards and forwards", () => {
    const loose: SavedLineup = {
      ...lineup,
      awayPlayers: [
        starter(1, "G", "Guard One"),
        starter(2, "G", "Guard Two"),
        starter(3, "F", "Forward One"),
        starter(4, "F", "Forward Two"),
        starter(5, "C", "Center"),
      ],
    };
    const source = buildRealMatchupSource(game("final", "2026-12-08"), index([loose], [], { savedAt: null, entries: [] }));
    expect(source.rosters.away.starters.map((entry) => entry.player.matchupPosition)).toEqual([...FIVE]);
  });

  it("puts a third guard in the open slot so the court still has five", () => {
    const loose: SavedLineup = {
      ...lineup,
      homePlayers: [
        starter(14, "F", "Forward One"),
        starter(15, "F", "Forward Two"),
        starter(11, "G", "Guard One"),
        starter(12, "G", "Guard Two"),
        starter(13, "G", "Guard Three"),
        { ...starter(16, "G", "Bench Guard"), starter: false },
      ],
    };
    const source = buildRealMatchupSource(game("final", "2026-12-08"), index([loose], [], { savedAt: null, entries: [] }));
    expect(source.rosters.home.starters.map((entry) => entry.player.name)).toEqual(["Guard One", "Guard Two", "Forward One", "Forward Two", "Guard Three"]);
    expect(source.rosters.home.bench.map((entry) => entry.player.name)).toEqual(["Bench Guard"]);
  });

  it("leaves a zero-minute line out and keeps a played game with no points", () => {
    const logs = [
      row(1, 2026, "2026-11-01", "MIA", 50, 0),
      row(1, 2026, "2026-11-02", "MIA", 40, null),
      row(1, 2026, "2026-11-03", "ATL", 0, 28),
      row(1, 2026, "2026-11-04", "MIA", 20, 30),
      ...Array.from({ length: 20 }, (_, index) => row(1, 2025, `2025-11-${String(index + 1).padStart(2, "0")}`, "MIA", 30, 32)),
    ];
    const source = buildRealMatchupSource(game("final", "2026-12-08"), index([lineup], logs, { savedAt: null, entries: [] }));
    const player = source.rosters.away.starters[0];
    expect(player?.samples.season).toMatchObject({ games: 2, averages: { pts: 10 } });
    expect(player?.samples.l20.games).toBe(2);
    expect(player?.samples.l20.averages).toEqual(player?.samples.season.averages);
    expect(player?.samples.h2h.games).toBe(1);
    expect(player?.samples.h2h.averages?.pts).toBe(0);
    expect(player?.samples.prior.games).toBe(20);
    expect(player?.samples.prior.averages?.pts).toBe(30);
  });

  it("keeps the current injury list off a final and on a game that has not started", () => {
    const report: SavedInjuryReport = {
      savedAt: "2026-12-10T03:00:00.000Z",
      entries: [{ playerId: 99, name: "Jaylen Brown", team: "BOS", position: "G", status: "OUT", description: "Knee" }],
    };
    const upcoming: SavedLineup = { ...lineup, date: "2026-12-10", source: "projected", lineupStatus: "projected" };
    const shared = index([lineup, upcoming], [], report);
    const final = buildRealMatchupSource(game("final", "2026-12-08"), shared);
    const scheduled = buildRealMatchupSource({ ...game("scheduled", "2026-12-10"), status: "scheduled" }, shared);
    expect(final.injuriesSaved).toBe(true);
    expect(final.rosters.away.injuries).toEqual([]);
    expect(scheduled.rosters.away.injuries.map((entry) => entry.playerName)).toEqual(["Jaylen Brown"]);
    expect(scheduled.rosters.away.injuries[0]?.impactNote).toBeNull();
    expect(scheduled.rosters.home.injuries).toEqual([]);
    expect(scheduled.rosters.lineupStatus).toBe("projected");
    expect(final.lineupSource).toBe("actual");
    expect(scheduled.lineupSource).toBe("projected");
  });

  it("leaves the lineup source empty when none was saved", () => {
    const source = buildRealMatchupSource(game("final", "2026-12-08"), index([], [], { savedAt: null, entries: [] }));
    expect(source.lineupSource).toBeNull();
  });
});
