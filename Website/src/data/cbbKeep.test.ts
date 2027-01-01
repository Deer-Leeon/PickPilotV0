import { describe, expect, it } from "vitest";
import {
  cbbFinalsMissingBox,
  cbbHorizonDates,
  collegeQuiet,
  collegeScoreEveryMs,
  dueCbbOddsDates,
  goatDatesForEastern,
  mergeCbbLatestOdds,
} from "./cbbKeep";
import type { SavedCbbGame, SavedCbbOdds, SavedCbbPlayerGame } from "./fixtures/cbb/savedCbb";

const now = Date.parse("2026-12-25T18:00:00.000Z");

function game(partial: Partial<SavedCbbGame> & Pick<SavedCbbGame, "id" | "date" | "startsAt" | "status">): SavedCbbGame {
  return {
    away: "1",
    home: "2",
    awayScore: null,
    homeScore: null,
    awayHalves: null,
    homeHalves: null,
    neutral: null,
    ...partial,
  };
}

function odds(gameId: string, date: string, line: number): SavedCbbOdds {
  return {
    gameId,
    date,
    book: "FD",
    spread: { away: { line, price: -110 }, home: { line: -line, price: -110 } },
    moneyline: { away: { line: null, price: 120 }, home: { line: null, price: -140 } },
    total: { over: { line: 140.5, price: -110 }, under: { line: 140.5, price: -110 } },
  };
}

describe("college scores", () => {
  it("asks every minute while busy, and every five minutes when quiet", () => {
    expect(collegeScoreEveryMs(false)).toBe(60_000);
    expect(collegeScoreEveryMs(true)).toBe(5 * 60_000);
  });
});

describe("college quiet", () => {
  it("stays fast while a college game is live, even when the NBA night is idle", () => {
    const games = [game({ id: "live", date: "2026-12-25", startsAt: "2026-12-25T17:00:00.000Z", status: "live", awayScore: 40, homeScore: 38 })];
    expect(collegeQuiet(games, now, "2026-12-25", "2026-12-24")).toBe(false);
  });

  it("is quiet on a day with no college games", () => {
    expect(collegeQuiet([], now, "2026-12-25", "2026-12-24")).toBe(true);
  });
});

describe("college horizon", () => {
  it("asks from yesterday through a week ahead, including the next UTC day", () => {
    const dates = cbbHorizonDates(Date.parse("2026-12-25T17:00:00.000Z"));
    expect(dates[0]).toBe("2026-12-24");
    expect(dates.at(-1)).toBe("2027-01-01");
    expect(goatDatesForEastern(["2026-12-28"])).toEqual(["2026-12-28", "2026-12-29"]);
  });
});

describe("college odds freeze", () => {
  it("keeps a started game's last line and takes a new line before tip", () => {
    const open = game({ id: "open", date: "2026-12-25", startsAt: "2026-12-25T23:00:00.000Z", status: "scheduled" });
    const live = game({ id: "live", date: "2026-12-25", startsAt: "2026-12-25T17:00:00.000Z", status: "live", awayScore: 40, homeScore: 38 });
    const merged = mergeCbbLatestOdds([odds("open", open.date, 3), odds("live", live.date, 6)], [odds("open", open.date, 4), odds("live", live.date, 1)], [open, live], now);
    expect(merged.find((row) => row.gameId === "open")?.spread.away.line).toBe(4);
    expect(merged.find((row) => row.gameId === "live")?.spread.away.line).toBe(6);
  });

  it("leaves a started game unlined when no line was saved before tip", () => {
    const live = game({ id: "live", date: "2026-12-25", startsAt: "2026-12-25T17:00:00.000Z", status: "live" });
    expect(mergeCbbLatestOdds([], [odds("live", live.date, 2)], [live], now)).toEqual([]);
  });

  it("keeps an open game's saved line when this round prices another night", () => {
    const tonight = game({ id: "tonight", date: "2026-12-25", startsAt: "2026-12-25T23:00:00.000Z", status: "scheduled" });
    const later = game({ id: "later", date: "2026-12-28", startsAt: "2026-12-28T23:00:00.000Z", status: "scheduled" });
    const merged = mergeCbbLatestOdds([odds("tonight", tonight.date, 3), odds("later", later.date, 7)], [odds("tonight", tonight.date, 4)], [tonight, later], now);
    expect(merged.find((row) => row.gameId === "tonight")?.spread.away.line).toBe(4);
    expect(merged.find((row) => row.gameId === "later")?.spread.away.line).toBe(7);
  });
});

describe("college boxes", () => {
  it("asks only for a final that still has no box", () => {
    const done = game({ id: "done", date: "2026-12-24", startsAt: "2026-12-24T23:00:00.000Z", status: "final", awayScore: 70, homeScore: 68 });
    const missing = game({ id: "missing", date: "2026-12-24", startsAt: "2026-12-25T01:00:00.000Z", status: "final", awayScore: 61, homeScore: 59 });
    const live = game({ id: "live", date: "2026-12-24", startsAt: "2026-12-25T02:00:00.000Z", status: "live", awayScore: 40, homeScore: 38 });
    const logs = [{ gameId: "done" }] as SavedCbbPlayerGame[];
    expect(cbbFinalsMissingBox([done, missing, live], logs, ["2026-12-24"]).map((row) => row.id)).toEqual(["missing"]);
  });
});

describe("college odds rota", () => {
  it("asks tonight every minute on a paid limit, then the next night", () => {
    const tries = new Map();
    expect(dueCbbOddsDates({ now, limit: 600, tonight: "2026-12-29", nextNight: "2026-12-30", laterNights: ["2026-12-31"], tries, laterCursor: 0 })).toEqual([
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
    ]);
  });
});
