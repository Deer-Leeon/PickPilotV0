import { describe, expect, it } from "vitest";
import type { Game, Team } from "@/data/types";
import {
  collegeClubRoster,
  collegeDefaultGame,
  collegeDefaultPlayer,
  collegeFindPlayer,
  collegeGameRoster,
  collegePlayerAverages,
  collegePlayerLog,
  type CollegePlayerBox,
} from "./collegePlayers";

const team = (id: string, abbr: string): Team => ({
  id: `cbb-${id}`,
  leagueId: "cbb",
  abbr,
  city: abbr,
  nickname: abbr,
  fullName: abbr,
  color: "#000000",
  logoKey: null,
  venue: null,
});

const msu = team("127", "MSU");
const ou = team("2514", "OU");
const duke = team("150", "DUKE");

function game(date: string, away: Team, home: Team, status: Game["status"] = "final"): Game {
  return {
    id: `${away.id}-${home.id}`,
    leagueId: "cbb",
    date,
    startsAt: `${date}T20:00:00Z`,
    status,
    network: "",
    venue: { name: "", city: "" },
    away: { team: away, record: { wins: 0, losses: 0 }, score: status === "final" ? 70 : null },
    home: { team: home, record: { wins: 0, losses: 0 }, score: status === "final" ? 80 : null },
    markets: null,
  };
}

function box(over: Partial<CollegePlayerBox> & Pick<CollegePlayerBox, "playerId" | "name" | "date">): CollegePlayerBox {
  return {
    gameId: over.gameId ?? over.date,
    team: "127",
    position: "G",
    min: 30,
    pts: 10,
    reb: 4,
    ast: 3,
    fg3m: 1,
    fgm: 4,
    fga: 9,
    starter: true,
    ...over,
  };
}

const fears = (date: string, over: Partial<CollegePlayerBox> = {}) => box({ playerId: "4711255", name: "Jeremy Fears Jr.", date, ...over });
const mate = (date: string, over: Partial<CollegePlayerBox> = {}) => box({ playerId: "111", name: "A Mate", date, min: 20, pts: 6, ...over });

describe("college Players from box scores", () => {
  it("lists who played a final, and who has played this season before tip", () => {
    const logs = [fears("2026-11-02"), mate("2026-11-02"), fears("2026-11-05", { min: 0, pts: 0 }), mate("2026-11-05")];
    const final = game("2026-11-02", ou, msu, "final");
    expect(collegeClubRoster(msu, final, logs).map((player) => player.id)).toEqual(["cbb-111", "cbb-4711255"]);
    const next = game("2026-11-08", duke, msu, "scheduled");
    expect(collegeClubRoster(msu, next, logs).map((player) => player.name)).toEqual(["A Mate", "Jeremy Fears Jr."]);
    expect(collegeClubRoster(msu, next, null)).toEqual([]);
  });

  it("keeps a missed game and a blank minute out of the log", () => {
    const schedule = [game("2026-11-02", ou, msu), game("2026-11-05", duke, msu), game("2026-11-08", msu, duke)];
    const logs = [fears("2026-11-02", { pts: 13 }), mate("2026-11-05"), fears("2026-11-08", { min: null, pts: null })];
    const log = collegePlayerLog("cbb-4711255", msu, logs, schedule);
    expect(log.map((row) => row.date)).toEqual(["2026-11-02"]);
    expect(log[0]).toMatchObject({ opponentAbbr: "OU", isHome: true, pts: 13 });
  });

  it("averages the window and leaves a blank figure out, never as zero", () => {
    const schedule = [game("2026-11-02", ou, msu), game("2026-11-05", duke, msu), game("2026-11-08", msu, duke)];
    const logs = [fears("2026-11-02", { pts: 10, reb: 4 }), fears("2026-11-05", { pts: null, reb: 6 }), fears("2026-11-08", { pts: 20, reb: 2 })];
    const log = collegePlayerLog("cbb-4711255", msu, logs, schedule);
    expect(collegePlayerAverages(log, "season")).toMatchObject({ games: 3, pts: 15, reb: 4 });
    expect(collegePlayerAverages(log, "l5").games).toBe(3);
    expect(collegePlayerAverages([], "l10")).toEqual({ games: 0, min: null, pts: null, reb: null, ast: null, fg3m: null });
  });

  it("opens the first boxed game, then the player with the most minutes", () => {
    const night = [game("2026-11-02", ou, duke), game("2026-11-02", ou, msu)];
    night[0]!.startsAt = "2026-11-02T18:00:00Z";
    night[1]!.startsAt = "2026-11-02T20:00:00Z";
    expect(collegeDefaultGame(night, new Set(["cbb-127"]))?.id).toBe("cbb-2514-cbb-127");
    const logs = [fears("2026-11-02", { min: 26 }), mate("2026-11-02", { min: 32 })];
    const opened = game("2026-11-02", ou, msu);
    const roster = collegeGameRoster(opened, [], logs);
    expect(collegeDefaultPlayer(opened, roster, [], logs)?.name).toBe("A Mate");
  });

  it("finds a named player on either club, even if he sat the final", () => {
    const opened = game("2026-11-05", duke, msu);
    const logs = [fears("2026-11-02"), fears("2026-11-05", { min: 0 })];
    expect(collegeFindPlayer("cbb-4711255", opened, [], logs)?.player.name).toBe("Jeremy Fears Jr.");
    expect(collegeFindPlayer("cbb-999", opened, [], logs)).toBeNull();
  });
});
