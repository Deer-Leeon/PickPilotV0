import { describe, expect, it } from "vitest";
import type { Game } from "@/data/types";
import { clubNights, teamChart, teamLog, teamMark, teamRate, teamSample, teamStreak, toScheduleNight, type ScheduleNight, type TeamBoxLine } from "./teamLog";

function night(partial: Partial<ScheduleNight> & Pick<ScheduleNight, "id" | "date" | "awayId" | "homeId">): ScheduleNight {
  return {
    startsAt: `${partial.date}T00:00:00Z`,
    status: "final",
    awayScore: 100,
    homeScore: 90,
    spreadAway: -4.5,
    spreadHome: 4.5,
    total: 220,
    moneylineAway: -180,
    moneylineHome: 150,
    ...partial,
  };
}

const boxes: TeamBoxLine[] = [{ date: "2026-12-01", teamId: "bos", opponentId: "nyk", pts: 110, reb: 44, ast: 26 }];

describe("toScheduleNight", () => {
  it("drops a score that is not final and a price of zero", () => {
    const game = {
      id: "bos-nyk",
      date: "2026-12-01",
      startsAt: "2026-12-01T00:00:00Z",
      status: "scheduled",
      away: { team: { id: "bos" }, score: 0 },
      home: { team: { id: "nyk" }, score: 0 },
      markets: {
        spread: { away: { line: -3 }, home: { line: 3 } },
        total: { over: { line: 220 } },
        moneyline: { away: { price: 0 }, home: { price: 140 } },
      },
    } as Game;
    expect(toScheduleNight(game)).toMatchObject({ awayScore: null, homeScore: null, moneylineAway: null, moneylineHome: 140, total: 220 });
  });
});

describe("clubNights", () => {
  it("keeps one club's side, the box line, and leaves the other club out", () => {
    const games = [
      night({ id: "bos-nyk", date: "2026-12-01", awayId: "bos", homeId: "nyk", awayScore: 110, homeScore: 100 }),
      night({ id: "chi-orl", date: "2026-12-01", awayId: "chi", homeId: "orl" }),
    ];
    const [row] = clubNights("bos", games, boxes);
    expect(row).toMatchObject({ id: "bos-nyk", opponentId: "nyk", atHome: false, score: 110, opponentScore: 100, spread: -4.5, pts: 110, reb: 44, ast: 26 });
    expect(clubNights("bos", games, boxes)).toHaveLength(1);
  });
});

describe("teamMark", () => {
  const base = clubNights("bos", [night({ id: "bos-nyk", date: "2026-12-01", awayId: "bos", homeId: "nyk", awayScore: 110, homeScore: 100 })], [])[0]!;

  it("wins only when the score is strictly greater", () => {
    expect(teamMark(base, "win")).toBe("hit");
    expect(teamMark({ ...base, score: 100, opponentScore: 110 }, "win")).toBe("miss");
    expect(teamMark({ ...base, score: 100, opponentScore: 100 }, "win")).toBe("push");
  });

  it("covers when the margin plus the spread is strictly over zero, and leaves a missing line out", () => {
    expect(teamMark(base, "spread")).toBe("hit");
    expect(teamMark({ ...base, score: 104, opponentScore: 100, spread: -4.5 }, "spread")).toBe("miss");
    expect(teamMark({ ...base, score: 104, opponentScore: 100, spread: -4 }, "spread")).toBe("push");
    expect(teamMark({ ...base, spread: null }, "spread")).toBeNull();
  });

  it("goes over only when the combined score is strictly over the total", () => {
    expect(teamMark(base, "total")).toBe("miss");
    expect(teamMark({ ...base, score: 120, opponentScore: 101 }, "total")).toBe("hit");
    expect(teamMark({ ...base, score: 110, opponentScore: 110 }, "total")).toBe("push");
    expect(teamMark({ ...base, total: null }, "total")).toBeNull();
  });

  it("leaves a game that has not finished out", () => {
    expect(teamMark({ ...base, score: null, opponentScore: null }, "win")).toBeNull();
  });
});

describe("teamSample", () => {
  const games = [1, 2, 3, 4, 5, 6].map((day) =>
    night({ id: `g${day}`, date: `2026-12-0${day}`, awayId: "bos", homeId: day % 2 === 0 ? "nyk" : "atl", awayScore: 100 + day, homeScore: 90 }),
  );
  const prior = night({ id: "old", date: "2026-01-02", awayId: "bos", homeId: "nyk", awayScore: 80, homeScore: 70 });
  const nights = clubNights("bos", [...games, prior], []);

  it("keeps last 5 inside this season and head to head across both, oldest first", () => {
    expect(teamSample(nights, "l5", null).map((row) => row.id)).toEqual(["g2", "g3", "g4", "g5", "g6"]);
    expect(teamSample(nights, "prior", null).map((row) => row.id)).toEqual(["old"]);
    expect(teamSample(nights, "h2h", "nyk").map((row) => row.id)).toEqual(["old", "g2", "g4", "g6"]);
    expect(teamSample(nights, "h2h", null)).toEqual([]);
  });
});

describe("teamRate", () => {
  it("leaves a push out of the rate and says nothing when nothing was decided", () => {
    const nights = clubNights(
      "bos",
      [
        night({ id: "w", date: "2026-12-01", awayId: "bos", homeId: "nyk", awayScore: 110, homeScore: 100 }),
        night({ id: "p", date: "2026-12-02", awayId: "bos", homeId: "nyk", awayScore: 104, homeScore: 100, spreadAway: -4 }),
        night({ id: "open", date: "2026-12-03", awayId: "bos", homeId: "nyk", status: "scheduled", awayScore: null, homeScore: null }),
      ],
      [],
    );
    expect(teamRate(teamSample(nights, "season", null), "spread")).toEqual({ hits: 1, total: 1, rate: 1 });
    expect(teamChart(nights, "spread").map((row) => row.id)).toEqual(["w"]);
    expect(teamLog(nights, "spread").map((row) => row.id)).toEqual(["p", "w"]);
    expect(teamRate([], "win")).toEqual({ hits: 0, total: 0, rate: null });
  });
});

describe("teamStreak", () => {
  it("counts this season's current run and ignores last season", () => {
    const nights = clubNights(
      "bos",
      [
        night({ id: "old", date: "2026-01-02", awayId: "bos", homeId: "nyk", awayScore: 70, homeScore: 100 }),
        night({ id: "l", date: "2026-12-01", awayId: "bos", homeId: "nyk", awayScore: 90, homeScore: 100 }),
        night({ id: "w1", date: "2026-12-02", awayId: "bos", homeId: "nyk", awayScore: 110, homeScore: 100 }),
        night({ id: "w2", date: "2026-12-03", awayId: "bos", homeId: "atl", awayScore: 111, homeScore: 100 }),
      ],
      [],
    );
    expect(teamStreak(nights)).toEqual({ side: "W", length: 2 });
    expect(teamStreak([])).toBeNull();
  });
});
