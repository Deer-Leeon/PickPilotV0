import { describe, expect, it } from "vitest";
import { REAL_SLATE_PIN, REAL_SLATE_TONIGHT } from "@/lib/realSlate";
import { buildRealGames, loadRealGames, realSlateDates, shownScore, type RealScheduleRow } from "./realSchedule";
import { NBA_TEAMS } from "./teams";

const SAMPLE: RealScheduleRow[] = [
  {
    date: "2026-10-20",
    startsAt: "2026-10-21T00:00:00.000Z",
    status: "final",
    away: "BOS",
    home: "NYK",
    awayScore: 100,
    homeScore: 90,
  },
  {
    date: "2026-10-21",
    startsAt: "2026-10-22T00:00:00.000Z",
    status: "scheduled",
    away: "BOS",
    home: "MIA",
    awayScore: 0,
    homeScore: 0,
  },
  {
    date: "2026-10-22",
    startsAt: "2026-10-23T00:00:00.000Z",
    status: "postponed",
    away: "NYK",
    home: "BOS",
    awayScore: 0,
    homeScore: 0,
  },
];

describe("real schedule", () => {
  it("hides a score unless the game is final", () => {
    expect(shownScore("scheduled", 0)).toBeNull();
    expect(shownScore("postponed", 0)).toBeNull();
    expect(shownScore("final", 0)).toBe(0);
    expect(shownScore("final", 111)).toBe(111);
    expect(shownScore("live", 14)).toBe(14);
    expect(shownScore("live", 0)).toBe(0);
  });

  it("counts earlier finals and leaves a scheduled 0–0 blank", () => {
    const games = buildRealGames(SAMPLE, NBA_TEAMS);
    const opener = games.find((game) => game.id === "bos-nyk");
    const next = games.find((game) => game.id === "bos-mia");
    const postponed = games.find((game) => game.date === "2026-10-22");
    expect(opener?.away.record).toEqual({ wins: 0, losses: 0 });
    expect(opener?.away.score).toBe(100);
    expect(opener?.home.score).toBe(90);
    expect(next?.away.record).toEqual({ wins: 1, losses: 0 });
    expect(next?.home.record).toEqual({ wins: 0, losses: 0 });
    expect(next?.away.score).toBeNull();
    expect(next?.home.score).toBeNull();
    expect(next?.status).toBe("scheduled");
    expect(postponed?.away.record).toEqual({ wins: 0, losses: 1 });
    expect(postponed?.home.record).toEqual({ wins: 1, losses: 0 });
    expect(postponed?.away.score).toBeNull();
    expect(postponed?.network).toBe("");
    expect(opener?.markets).toBeNull();
    expect(next?.markets).toBeNull();
  });

  it("keeps the saved live clock on a game in progress", () => {
    const games = buildRealGames(
      [
        {
          date: "2026-12-25",
          startsAt: "2026-12-26T00:30:00.000Z",
          status: "live",
          away: "MIA",
          home: "BOS",
          awayScore: 59,
          homeScore: 93,
          period: 3,
          clock: "0.0",
          gameStatus: "3rd Qtr",
          clockAt: "2026-12-25T21:36:00.000Z",
        },
      ],
      NBA_TEAMS,
    );
    expect(games[0]?.liveClock).toEqual({
      period: 3,
      clock: "0.0",
      status: "3rd Qtr",
      sampledAt: Date.parse("2026-12-25T21:36:00.000Z"),
    });
  });

  it("opens on the next night when 9 Dec 2026 has no games, and does not call that night today", () => {
    const games = loadRealGames();
    const dates = realSlateDates(games, REAL_SLATE_PIN);
    expect(games.filter((game) => game.date === REAL_SLATE_PIN)).toHaveLength(0);
    expect(dates.find((entry) => entry.isToday)?.date).toBe(REAL_SLATE_TONIGHT);
    expect(dates.some((entry) => entry.live)).toBe(false);
    expect(games.filter((game) => game.date === REAL_SLATE_TONIGHT).length).toBeGreaterThan(0);
  });

  it("calls today the live night when that day has games", () => {
    const dates = realSlateDates(loadRealGames(), REAL_SLATE_TONIGHT);
    expect(dates.find((entry) => entry.live)?.date).toBe(REAL_SLATE_TONIGHT);
    expect(dates.find((entry) => entry.isToday)?.date).toBe(REAL_SLATE_TONIGHT);
  });

  it("keeps a final score and a record that matches the earlier finals", () => {
    const games = loadRealGames();
    const final = games.find((game) => game.date === "2026-12-08" && game.id === "bos-atl");
    expect(final?.status).toBe("final");
    expect(final?.away.score).toBe(111);
    expect(final?.home.score).toBe(97);

    const finished = games.find((game) => game.date === REAL_SLATE_TONIGHT && game.id === "chi-orl");
    expect(finished?.status).toBe("final");
    expect(finished?.away.score).toBe(106);
    expect(finished?.home.score).toBe(101);
    expect(finished?.markets?.spread.away.line).toBe(8.5);
    expect(finished?.markets?.spread.away.price).toBe(-115);
    expect(finished?.openMarkets?.spread.away.line).toBe(8.5);
    expect(finished?.openMarkets?.spread.away.price).toBe(-106);
    expect(finished?.lineFeed).toBe("odds");
    expect(finished?.markets?.total.over.line).toBe(222.5);
    expect(finished?.markets?.total.over.line).not.toBe(106 + 101);

    const scheduled = games.find((game) => game.date === "2026-12-11" && game.id === "sas-bos");
    expect(scheduled?.status).toBe("final");
    expect(scheduled?.away.score).toBe(84);
    expect(scheduled?.home.score).toBe(94);
    const upcoming = games.find((game) => game.status === "scheduled");
    expect(upcoming?.away.score).toBeNull();
    expect(upcoming?.home.score).toBeNull();
    expect(scheduled?.markets?.spread.away.line).toBe(-2.5);
    expect(scheduled?.markets?.total.over.line).toBe(211.5);
    expect(scheduled?.markets?.total.under.line).toBe(211.5);
    expect(scheduled?.openMarkets?.spread.away.line).toBe(-2.5);
    expect(scheduled?.lineFeed).toBe("odds");

    const openingOnly = games.find((game) => game.date === "2026-12-03" && game.id === "was-mia");
    expect(openingOnly?.lineFeed).toBe("bdl");
    expect(openingOnly?.openMarkets?.spread.away.line).toBe(10.5);
    expect(openingOnly?.markets?.spread.away.line).toBe(10.5);

    const latestOnly = games.find((game) => game.date === "2026-12-13" && game.id === "tor-okc");
    expect(latestOnly?.lineFeed).toBe("odds");
    expect(latestOnly?.openMarkets?.spread.away.line).toBe(4.5);
    expect(latestOnly?.markets?.spread.away.line).toBe(4.5);
    expect(loadRealGames(2025).some((game) => game.date >= "2026-10-20")).toBe(false);
    expect(loadRealGames(2025).find((game) => game.date === "2026-06-13" && game.id === "nyk-sas")).toMatchObject({
      status: "final",
      away: { score: 94 },
      home: { score: 90 },
    });
    if (final?.markets) expect(final.markets.spread.away.book).toBe("FD");
    expect(final?.markets?.total.over.line).not.toBe(111 + 97);

    const record = recordBefore(games, "BOS", "2026-12-08");
    const side = final?.away.team.abbr === "BOS" ? final.away : final?.home;
    expect(side?.record).toEqual(record);
  });
});

/** Wins and losses from finals strictly before a date. A tie counts for neither side. */
function recordBefore(games: readonly { date: string; status: string; away: { team: { abbr: string }; score?: number | null }; home: { team: { abbr: string }; score?: number | null } }[], abbr: string, date: string) {
  let wins = 0;
  let losses = 0;
  for (const game of games) {
    if (game.date >= date || game.status !== "final") continue;
    if (typeof game.away.score !== "number" || typeof game.home.score !== "number" || game.away.score === game.home.score) continue;
    const side = game.away.team.abbr === abbr ? "away" : game.home.team.abbr === abbr ? "home" : null;
    if (!side) continue;
    const won = side === "away" ? game.away.score > game.home.score : game.home.score > game.away.score;
    if (won) wins += 1;
    else losses += 1;
  }
  return { wins, losses };
}
