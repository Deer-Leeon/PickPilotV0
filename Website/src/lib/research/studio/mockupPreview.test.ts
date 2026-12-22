import { describe, expect, it } from "vitest";
import type { Team } from "@/data/types";
import { formatRecord } from "@/lib/format";
import { formatWinPercent, noVig, winPercents } from "@/lib/research/odds";
import type { MockupLastFive, MockupLastFiveClub, MockupLastFiveGame } from "./mockupLastFive";
import type { MockupOdds, MockupOddsSide } from "./mockupOdds";
import { mockupPreview } from "./mockupPreview";
import { conferencePlace, type MockupStandings, type MockupStandingClub } from "./mockupStandings";
import type { MockupWin } from "./mockupWin";
import type { MockupRest, MockupRestClub } from "./teamRest";

const celtics: Team = {
  id: "bos",
  leagueId: "nba",
  abbr: "BOS",
  city: "Boston",
  nickname: "Celtics",
  fullName: "Boston Celtics",
  color: "#007A33",
  logoKey: "1610612738",
  venue: null,
};

const knicks: Team = {
  id: "nyk",
  leagueId: "nba",
  abbr: "NYK",
  city: "New York",
  nickname: "Knicks",
  fullName: "New York Knicks",
  color: "#F58426",
  logoKey: "1610612752",
  venue: null,
};

function standing(team: Team, wins: number, losses: number, rank: number, conference: string): MockupStandingClub {
  return {
    team,
    conference,
    conferenceRank: rank,
    record: { wins, losses },
    home: { wins: 10, losses: 3 },
    road: { wins: 8, losses: 5 },
  };
}

function game(score: number, opponentScore: number, mark: MockupLastFiveGame["mark"] = "hit"): MockupLastFiveGame {
  return {
    id: `${score}-${opponentScore}`,
    date: "2026-12-10",
    opponentId: "mia",
    opponentAbbr: "MIA",
    opponentLogoKey: null,
    atHome: true,
    score,
    opponentScore,
    result: score > opponentScore ? "win" : score < opponentScore ? "loss" : null,
    spread: -3.5,
    mark,
  };
}

function lastFiveClub(team: Team, scores: readonly [number, number][], record: { hits: number; misses: number } | null): MockupLastFiveClub {
  return {
    team,
    games: scores.map(([score, opponentScore]) => game(score, opponentScore)),
    record,
  };
}

function oddsSide(team: Team, spread: string, spreadPrice: string, money: string, total: string): MockupOddsSide {
  return {
    team,
    record: { wins: 10, losses: 8 },
    spread: { line: spread, price: spreadPrice },
    moneyline: { price: money },
    total: { line: total, price: "-110" },
  };
}

const DATE = "2026-12-18";

const standings: MockupStandings = {
  playerId: "jayson-tatum",
  away: standing(celtics, 18, 8, 2, "East"),
  home: standing(knicks, 16, 10, 4, "East"),
  side: "away",
  gameDate: DATE,
  tables: [],
};

const lastFive: MockupLastFive = {
  playerId: "jayson-tatum",
  away: lastFiveClub(celtics, [[110, 100], [98, 101], [120, 111], [105, 99], [99, 108]], { hits: 3, misses: 2 }),
  home: lastFiveClub(knicks, [[101, 99], [88, 97], [112, 100], [95, 102], [108, 104]], { hits: 2, misses: 3 }),
  side: "away",
  gameDate: DATE,
};

function restClub(team: Team, restDays: number | null, recent: number | null): MockupRestClub {
  return { team, restDays, recent, window: [] };
}

const rest: MockupRest = {
  playerId: "jayson-tatum",
  club: restClub(celtics, 0, 3),
  opponent: restClub(knicks, 2, 2),
  gameDate: DATE,
};

const odds: MockupOdds = {
  playerId: "jayson-tatum",
  away: oddsSide(celtics, "+4.5", "-110", "+150", "O 224.5"),
  home: oddsSide(knicks, "-4.5", "-110", "-180", "U 224.5"),
  side: "away",
  gameDate: DATE,
  matchup: "BOS @ NYK",
  path: null,
  oneSave: true,
};

const win: MockupWin = {
  playerId: "jayson-tatum",
  away: { team: celtics, price: 150 },
  home: { team: knicks, price: -180 },
  side: "away",
  gameDate: DATE,
};

function numbersIn(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?/g) ?? [];
}

function figuresOnWidgets(): Set<string> {
  const figures = new Set<string>();
  const add = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return;
    for (const figure of numbersIn(String(value))) figures.add(figure);
  };
  for (const club of [standings.away, standings.home]) {
    if (!club) continue;
    if (club.record) add(formatRecord(club.record));
    if (club.home) add(formatRecord(club.home));
    if (club.road) add(formatRecord(club.road));
    add(conferencePlace(club.conferenceRank, club.conference));
  }
  for (const club of [lastFive.away, lastFive.home]) {
    if (!club) continue;
    add(club.games.length);
    add(club.games.filter((row) => row.score > row.opponentScore).length);
    if (club.record) {
      add(club.record.hits);
      add(club.record.misses);
    }
    for (const row of club.games) {
      add(row.score);
      add(row.opponentScore);
    }
  }
  for (const club of [rest.club, rest.opponent]) {
    if (!club) continue;
    add(club.restDays);
    add(club.recent);
  }
  for (const side of [odds.away, odds.home]) {
    if (!side) continue;
    add(side.spread?.line);
    add(side.spread?.price);
    add(side.moneyline?.price);
    add(side.total?.line);
  }
  const reading = win.away && win.home ? noVig(win.away.price, win.home.price) : null;
  if (reading) {
    const percents = winPercents(reading);
    add(formatWinPercent(percents.away));
    add(formatWinPercent(percents.home));
  }
  return figures;
}

describe("mockupPreview", () => {
  it("quotes only figures already on the widgets", () => {
    const preview = mockupPreview({ rest, win, lastFive, standings, odds });
    expect(preview?.matchup).toBe("BOS @ NYK");
    expect(preview?.away.record).toBe("18-8");
    expect(preview?.away.place).toBe("2nd East");
    expect(preview?.away.lastFiveWins).toBe(3);
    expect(preview?.away.ats).toBe("3–2");
    expect(preview?.away.rest).toBe("Back-to-back");
    expect(preview?.home.rest).toBe("2 days rest");
    expect(preview?.away.recent).toBe("3 games");
    expect(preview?.sentences.length).toBeGreaterThan(0);
    const allowed = figuresOnWidgets();
    const spoken = [
      ...(preview?.sentences ?? []),
      preview?.away.record,
      preview?.away.place,
      preview?.away.home,
      preview?.away.road,
      preview?.away.ats,
      preview?.away.rest,
      preview?.away.recent,
      preview?.home.rest,
      preview?.home.recent,
      preview?.home.record,
      preview?.home.place,
      preview?.noVig?.awayPercent,
      preview?.noVig?.homePercent,
    ];
    for (const text of spoken) {
      if (!text) continue;
      for (const figure of numbersIn(text)) {
        expect(allowed.has(figure)).toBe(true);
      }
    }
    expect(preview?.sentences[0]).toBe("The Celtics (18-8, 2nd East) visit the Knicks (16-10, 4th East).");
    expect(preview?.sentences[1]).toContain("Celtics won 3 of 5");
    expect(preview?.sentences[1]).toContain("covered 3–2");
    expect(preview?.sentences[1]).toContain("The Celtics are on a back-to-back, and the Knicks have 2 days of rest.");
    expect(preview?.noVig?.awayPercent).toBe("38.4%");
    expect(preview?.noVig?.homePercent).toBe("61.6%");
  });

  it("leaves a missing record, place, last five, or rest figure out", () => {
    const preview = mockupPreview({
      rest: { ...rest, club: restClub(celtics, null, 0), opponent: restClub(knicks, null, null) },
      lastFive: {
        ...lastFive,
        away: { team: celtics, games: [], record: null },
        home: lastFive.home,
      },
      standings: {
        ...standings,
        away: { team: celtics, conference: "East", conferenceRank: null, record: null, home: null, road: null },
      },
      odds,
    });
    expect(preview?.away.record).toBeNull();
    expect(preview?.away.place).toBeNull();
    expect(preview?.away.lastFiveWins).toBeNull();
    expect(preview?.away.rest).toBeNull();
    expect(preview?.home.recent).toBeNull();
    expect(preview?.sentences[0]).toBe("The Celtics visit the Knicks (16-10, 4th East).");
    expect(preview?.sentences.join(" ")).not.toContain("Celtics won");
    expect(preview?.sentences.join(" ")).not.toContain("rest");
    expect(preview?.sentences.join(" ")).not.toContain("Celtics have");
  });

  it("does not speak a missing line as 0", () => {
    const preview = mockupPreview({
      rest,
      win,
      lastFive,
      standings,
      odds: { ...odds, away: null, home: null, path: null, oneSave: false },
    });
    expect(preview?.sentences.join(" ")).not.toMatch(/\b0\b/);
    expect(preview?.sentences.join(" ")).not.toContain("No line was saved");
    expect(preview?.noVig).not.toBeNull();
  });

  it("quotes the no-vig price only when Win bar and Odds share a date", () => {
    const same = mockupPreview({ rest, win, lastFive, standings, odds });
    const other = mockupPreview({ rest, win: { ...win, gameDate: "2026-12-16" }, lastFive, standings, odds });
    expect(same?.noVig).not.toBeNull();
    expect(other?.noVig).toBeNull();
  });

  it("leads with the favourite's chance, and quotes the saved report only for the same game", () => {
    const preview = mockupPreview({ rest, win, lastFive, standings, odds });
    expect(preview?.headline).toBe("Knicks 61.6% to beat the Celtics");
    expect(mockupPreview({ rest, lastFive, standings, odds })?.headline).toBe("Celtics (18-8) at Knicks (16-10)");
    const report = {
      playerId: "jayson-tatum",
      away: { team: celtics, entries: [] },
      home: {
        team: knicks,
        entries: [
          {
            id: "inj-brunson",
            teamId: "nyk",
            playerId: "jalen-brunson",
            playerName: "Jalen Brunson",
            position: "G" as const,
            status: "OUT" as const,
            injury: "Left Ankle Sprain",
            impactNote: null,
            headshotKey: null,
            minutes: 35.1,
            points: 27.4,
            averagesSeason: 2026,
            withoutHim: null,
          },
        ],
      },
      side: "away" as const,
      gameDate: DATE,
      saved: true,
    };
    expect(mockupPreview({ rest, win, lastFive, standings, odds, injuries: report })?.sentences.at(-1)).toBe(
      "Jalen Brunson is out for the Knicks (35.1 min · 27.4 pts).",
    );
    expect(mockupPreview({ rest, win, lastFive, standings, odds, injuries: { ...report, saved: false } })?.sentences.join(" ")).not.toContain("Brunson");
    expect(mockupPreview({ rest, win, lastFive, standings, odds, injuries: { ...report, gameDate: "2026-12-16" } })?.sentences.join(" ")).not.toContain("Brunson");
  });

  it("returns nothing when the club has no saved matchup", () => {
    expect(mockupPreview({})).toBeNull();
    expect(
      mockupPreview({
        odds: { ...odds, gameDate: null, away: null, home: null },
        standings: { ...standings, gameDate: null, away: null, home: null },
      }),
    ).toBeNull();
  });

  it("builds a college-shaped preview with no report, and says neutral only from the same game's Venue splits", () => {
    const splits = { playerId: "jayson-tatum", away: null, home: null, side: "away" as const, gameDate: DATE, neutral: true };
    const neutral = mockupPreview({ rest, lastFive, standings, odds, splits });
    expect(neutral?.neutral).toBe(true);
    expect(neutral?.headline).toBe("Celtics (18-8) vs. Knicks (16-10)");
    expect(neutral?.sentences[0]).toBe("The Celtics (18-8, 2nd East) and the Knicks (16-10, 4th East) meet at a neutral site.");
    expect(neutral?.sentences.join(" ")).not.toContain(" is out ");
    const elsewhere = mockupPreview({ rest, lastFive, standings, odds, splits: { ...splits, gameDate: "2026-12-16" } });
    expect(elsewhere?.neutral).toBe(false);
    expect(elsewhere?.sentences[0]).toContain("visit");
    expect(mockupPreview({ rest, lastFive, standings, odds, splits: { ...splits, neutral: null } })?.sentences[0]).toContain("visit");
    const schools = mockupPreview({ rest, lastFive, standings, odds, splits, schools: true });
    expect(schools?.sentences[0]).toBe("Celtics (18-8, 2nd East) and Knicks (16-10, 4th East) meet at a neutral site.");
    expect(schools?.sentences.join(" ")).not.toMatch(/\b[Tt]he (Celtics|Knicks)/);
  });

  it("falls back to the records when Win predictor's game is another date", () => {
    expect(mockupPreview({ rest, win: { ...win, gameDate: "2026-12-16" }, lastFive, standings, odds })?.headline).toBe("Celtics (18-8) at Knicks (16-10)");
  });
});
