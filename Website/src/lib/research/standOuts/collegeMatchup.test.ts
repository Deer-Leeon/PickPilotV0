import { describe, expect, it } from "vitest";
import type { Game, GameMarkets, Team } from "@/data/types";
import type { MockupTop25Club } from "@/lib/research/studio/mockupTop25";
import type { MockupRestClub } from "@/lib/research/studio/teamRest";
import { collegeMatchupStandOuts } from "./collegeMatchup";
import { standOutTargets } from "./targets";

function club(id: string, nickname: string): Team {
  return {
    id,
    leagueId: "cbb",
    abbr: nickname.slice(0, 3).toUpperCase(),
    city: nickname,
    nickname,
    fullName: nickname,
    color: "#000000",
    logoKey: null,
    venue: { name: "Arena", city: "Town" },
  };
}

const AWAY = club("cbb-2473", "Oakland");
const HOME = club("cbb-127", "Michigan State");

const MARKETS: GameMarkets = {
  spread: {
    away: { line: 12.5, price: -110, book: "DK", isBest: true },
    home: { line: -12.5, price: -110, book: "DK", isBest: true },
  },
  moneyline: {
    away: { line: null, price: 400, book: "DK", isBest: true },
    home: { line: null, price: -500, book: "DK", isBest: true },
  },
  total: {
    over: { line: 140.5, price: -110, book: "DK", isBest: true },
    under: { line: 140.5, price: -110, book: "DK", isBest: true },
  },
};

const GAME: Game = {
  id: "cbb-2473-cbb-127",
  leagueId: "cbb",
  date: "2026-12-22",
  startsAt: "2026-12-22T23:00:00Z",
  status: "scheduled",
  network: "",
  venue: { name: "Arena", city: "Town" },
  away: { team: AWAY, record: { wins: 8, losses: 3 } },
  home: { team: HOME, record: { wins: 9, losses: 2 }, rank: 5 },
  markets: MARKETS,
};

function rest(team: Team, restDays: number | null): MockupRestClub {
  return { team, restDays, recent: restDays === null ? null : 1, window: [] };
}

function top25(team: Team, wins: number, losses: number): MockupTop25Club {
  return {
    team,
    tiles: {
      top25: wins + losses === 0 ? null : { wins, losses },
      unranked: null,
      overall: null,
      bestWin: null,
    },
    games: [],
  };
}

describe("collegeMatchupStandOuts", () => {
  it("calls out a ranked club, a rest gap of two, and a Top 25 record with five games", () => {
    const found = collegeMatchupStandOuts({
      game: GAME,
      rest: { away: rest(AWAY, 5), home: rest(HOME, 2) },
      top25: { away: top25(AWAY, 0, 3), home: top25(HOME, 5, 1) },
    });
    expect(found.find((item) => item.id === "rank:cbb-2473-cbb-127:cbb-127")).toMatchObject({
      figure: "#5",
      targets: [standOutTargets.team("cbb-127")],
    });
    expect(found.find((item) => item.id === "rest:cbb-2473")).toMatchObject({
      tone: "good",
      figure: "+3",
      targets: [standOutTargets.rest],
    });
    expect(found.find((item) => item.id === "top25:cbb-127")).toMatchObject({
      tone: "good",
      figure: "83%",
      text: "Won 5 of 6 this season vs Top 25",
      targets: [standOutTargets.top25],
    });
    expect(found.some((item) => item.id === "top25:cbb-2473")).toBe(false);
  });

  it("leaves a one-day rest gap and a four-game Top 25 sample out", () => {
    const found = collegeMatchupStandOuts({
      game: GAME,
      rest: { away: rest(AWAY, 2), home: rest(HOME, 1) },
      top25: { away: top25(AWAY, 4, 0), home: top25(HOME, 2, 2) },
    });
    expect(found.some((item) => item.id.startsWith("rest:"))).toBe(false);
    expect(found.some((item) => item.id.startsWith("top25:"))).toBe(false);
  });

  it("calls out a missing line and leaves first-game rest unknown", () => {
    const found = collegeMatchupStandOuts({
      game: { ...GAME, markets: null },
      rest: { away: rest(AWAY, null), home: rest(HOME, null) },
      top25: { away: top25(AWAY, 0, 0), home: top25(HOME, 0, 0) },
    });
    expect(found.find((item) => item.id === "line:cbb-2473-cbb-127")).toMatchObject({
      figure: "None",
      targets: [standOutTargets.line("cbb-2473-cbb-127")],
    });
    expect(found.some((item) => item.id.startsWith("rest:"))).toBe(false);
  });

  it("calls out a Top 25 record only when the rate is far from even", () => {
    const even = collegeMatchupStandOuts({
      game: GAME,
      rest: { away: rest(AWAY, 2), home: rest(HOME, 2) },
      top25: { away: top25(AWAY, 3, 3), home: top25(HOME, 1, 4) },
    });
    expect(even.some((item) => item.id === "top25:cbb-2473")).toBe(false);
    expect(even.find((item) => item.id === "top25:cbb-127")).toMatchObject({ tone: "bad", figure: "20%" });
  });
});
