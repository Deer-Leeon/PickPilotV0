import { describe, expect, it } from "vitest";
import type { Game, GameStatus, Team } from "@/data/types";
import {
  finalsBefore,
  formatRecentGames,
  formatRest,
  mockupRestFor,
  REST_WINDOW,
  restCharge,
  restClause,
  restDays,
  restEdge,
  restEdgeSentence,
  restMatchup,
  restSentence,
  restTone,
  restWindow,
  type MockupRestClub,
} from "./teamRest";

const team = (id: string, nickname: string): Team =>
  ({ id, leagueId: "nba", abbr: id.toUpperCase(), city: "", nickname, fullName: nickname, color: "#000", logoKey: id, venue: null }) as Team;

const SAS = team("sas", "Spurs");
const BOS = team("bos", "Celtics");
const NYK = team("nyk", "Knicks");

const game = (date: string, away: Team, home: Team, status: GameStatus = "final"): Game =>
  ({
    id: `${away.id}-${home.id}-${date}`,
    leagueId: "nba",
    date,
    startsAt: `${date}T23:00:00Z`,
    status,
    network: "",
    venue: { name: "", city: "" },
    away: { team: away, record: { wins: 0, losses: 0 } },
    home: { team: home, record: { wins: 0, losses: 0 } },
    markets: null,
  }) as Game;

describe("restDays", () => {
  it("is 0 on a back-to-back, not null", () => {
    expect(restDays("2026-12-19", ["2026-12-18"])).toBe(0);
  });

  it("counts the full days off since the latest earlier game", () => {
    expect(restDays("2026-12-19", ["2026-12-10", "2026-12-16"])).toBe(2);
    expect(restDays("2027-01-02", ["2026-12-30"])).toBe(2);
  });

  it("is null when there is no earlier game", () => {
    expect(restDays("2026-12-19", [])).toBeNull();
    expect(restDays("2026-12-19", ["2026-12-19", "2026-12-21"])).toBeNull();
  });
});

describe("finalsBefore", () => {
  const games = [
    game("2026-04-10", SAS, BOS),
    game("2026-10-25", SAS, NYK),
    game("2026-12-15", BOS, SAS, "postponed"),
    game("2026-12-16", NYK, BOS),
    game("2026-12-17", SAS, NYK),
    game("2026-12-19", SAS, BOS, "scheduled"),
  ];

  it("keeps the club's finals in the same season, before the game", () => {
    expect(finalsBefore("sas", "2026-12-19", games)).toEqual(["2026-10-25", "2026-12-17"]);
  });

  it("ignores last season, so an opener has no rest figure", () => {
    expect(restDays("2026-10-25", finalsBefore("sas", "2026-10-25", games))).toBeNull();
  });

  it("leaves a postponed game out", () => {
    expect(finalsBefore("bos", "2026-12-19", games)).toEqual(["2026-12-16"]);
  });
});

describe("restWindow", () => {
  it("covers exactly the eight days before the game, oldest first", () => {
    const window = restWindow("2026-12-19", ["2026-12-10", "2026-12-11", "2026-12-18", "2026-12-19"]);
    expect(window).toHaveLength(REST_WINDOW);
    expect(window[0]?.date).toBe("2026-12-11");
    expect(window.at(-1)?.date).toBe("2026-12-18");
    expect(window.filter((day) => day.played).map((day) => day.date)).toEqual(["2026-12-11", "2026-12-18"]);
    expect(window.find((day) => day.date === "2026-12-11")?.opponent).toBeNull();
  });

  it("names the opponent on a played day", () => {
    const window = restWindow("2026-12-19", ["2026-12-18"], { "2026-12-18": { abbr: "NYK", logoKey: "nyk" } });
    expect(window.at(-1)).toEqual({ date: "2026-12-18", played: true, opponent: { abbr: "NYK", logoKey: "nyk" } });
  });
});

describe("restCharge and restTone", () => {
  it("lights one segment for a back-to-back and caps at four", () => {
    expect(restCharge(0)).toBe(1);
    expect(restCharge(1)).toBe(2);
    expect(restCharge(2)).toBe(3);
    expect(restCharge(3)).toBe(4);
    expect(restCharge(9)).toBe(4);
    expect(restCharge(null)).toBeNull();
  });

  it("marks a back-to-back bad and one day off uncertain", () => {
    expect(restTone(0)).toBe("bad");
    expect(restTone(1)).toBe("warn");
    expect(restTone(2)).toBe("good");
  });
});

describe("wording", () => {
  const club = (restDays: number | null, recent: number | null, nickname = "Spurs"): MockupRestClub => ({
    team: { ...team(nickname.toLowerCase(), nickname), fullName: `City ${nickname}` },
    restDays,
    recent,
    window: [],
  });

  it("names rest the way the card says it", () => {
    expect(formatRest(0)).toBe("Back-to-back");
    expect(formatRest(1)).toBe("1 day rest");
    expect(formatRest(3)).toBe("3 days rest");
  });

  it("counts games and words rest for the preview", () => {
    expect(formatRecentGames(0)).toBe("no games");
    expect(formatRecentGames(1)).toBe("1 game");
    expect(formatRecentGames(3)).toBe("3 games");
    expect(restClause("Spurs", 0)).toBe("the Spurs are on a back-to-back");
    expect(restClause("Spurs", 1)).toBe("the Spurs have 1 day of rest");
    expect(restClause("Spurs", 4)).toBe("the Spurs have 4 days of rest");
    expect(restClause("Gonzaga", 0, true)).toBe("Gonzaga is on a back-to-back");
    expect(restClause("Gonzaga", 6, true)).toBe("Gonzaga has 6 days of rest");
  });

  it("writes one sentence per club", () => {
    expect(restSentence(club(2, 2))).toBe("Coming off 2 days of rest, with 2 games in the last 8 days.");
    expect(restSentence(club(1, 1))).toBe("Coming off 1 day of rest, with 1 game in the last 8 days.");
    expect(restSentence(club(0, 4))).toBe("Second night of a back-to-back, with 4 games in the last 8 days.");
    expect(restSentence(club(10, 0))).toBe("Coming off 10 days of rest, with no games in the last 8 days.");
    expect(restSentence(club(null, 0))).toBe("First game of the season.");
    expect(restSentence(club(null, null))).toBeNull();
  });

  it("compares the clubs only when both figures exist", () => {
    expect(restEdge(2, 0)).toBe(2);
    expect(restEdge(null, 1)).toBeNull();
    expect(restEdgeSentence(club(0, 3), club(1, 2, "Celtics"))).toBe("The City Celtics have 1 more day of rest than the City Spurs.");
    expect(restEdgeSentence(club(3, 1), club(1, 2, "Celtics"))).toBe("The City Spurs have 2 more days of rest than the City Celtics.");
    expect(restEdgeSentence(club(2, 1), club(2, 2, "Celtics"))).toBe("Both clubs have the same rest.");
    expect(restEdgeSentence(club(null, 0), club(2, 2, "Celtics"))).toBeNull();
  });
});

describe("restMatchup", () => {
  const games = [
    game("2026-12-12", SAS, NYK),
    game("2026-12-18", SAS, NYK),
    game("2026-12-19", BOS, SAS, "scheduled"),
  ];

  it("counts away and home back from the game, with the eight-day strip", () => {
    const rest = restMatchup(games[2]!, games);
    expect(rest.home.team.id).toBe("sas");
    expect(rest.home.restDays).toBe(0);
    expect(rest.home.recent).toBe(2);
    expect(rest.home.window).toHaveLength(REST_WINDOW);
    expect(rest.home.window.filter((day) => day.played).map((day) => day.date)).toEqual(["2026-12-12", "2026-12-18"]);
    expect(rest.home.window.find((day) => day.date === "2026-12-18")?.opponent).toEqual({ abbr: "NYK", logoKey: "nyk" });
  });

  it("has no rest figure for a club playing its first game of the season", () => {
    const rest = restMatchup(games[2]!, games);
    expect(rest.away.team.id).toBe("bos");
    expect(rest.away.restDays).toBeNull();
    expect(rest.away.recent).toBe(0);
    expect(restSentence(rest.away)).toBe("First game of the season.");
  });

  it("copies the matchup AP rank onto each club", () => {
    const ranked = { ...games[2]!, away: { ...games[2]!.away, rank: 8 }, home: { ...games[2]!.home, rank: 2 } };
    const rest = restMatchup(ranked, [games[0]!, games[1]!, ranked]);
    expect(rest.away.rank).toBe(8);
    expect(rest.home.rank).toBe(2);
  });
});

describe("mockupRestFor", () => {
  const games = [
    game("2026-12-12", SAS, NYK),
    game("2026-12-16", BOS, NYK),
    game("2026-12-18", SAS, BOS),
    game("2026-12-19", BOS, SAS, "scheduled"),
  ];

  it("counts both clubs back from the same game", () => {
    const rest = mockupRestFor("p1", SAS, games[3]!, games);
    expect(rest.gameDate).toBe("2026-12-19");
    expect(rest.club.restDays).toBe(0);
    expect(rest.club.recent).toBe(2);
    expect(rest.opponent?.team.id).toBe("bos");
    expect(rest.opponent?.restDays).toBe(0);
    expect(rest.opponent?.recent).toBe(2);
  });

  it("has no figures when the club has no saved game", () => {
    const rest = mockupRestFor("p1", SAS, null, games);
    expect(rest.opponent).toBeNull();
    expect(rest.gameDate).toBeNull();
    expect(rest.club.restDays).toBeNull();
    expect(rest.club.recent).toBeNull();
    expect(rest.club.window).toEqual([]);
  });
});
