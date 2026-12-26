import { describe, expect, it } from "vitest";
import type { Game, GameMarkets, Team } from "@/data/types";
import { studioLinks } from "@/lib/routes";
import { collegeSlateStandOuts } from "./collegeSlate";
import { standOutTargets } from "./targets";

const links = studioLinks("cbb", "2026-11-02", "2026-11-02");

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

const MARKETS: GameMarkets = {
  spread: {
    away: { line: 4.5, price: -110, book: "DK", isBest: true },
    home: { line: -4.5, price: -110, book: "DK", isBest: true },
  },
  moneyline: {
    away: { line: null, price: 150, book: "DK", isBest: true },
    home: { line: null, price: -170, book: "DK", isBest: true },
  },
  total: {
    over: { line: 140.5, price: -110, book: "DK", isBest: true },
    under: { line: 140.5, price: -110, book: "DK", isBest: true },
  },
};

function game(partial: Partial<Game> & Pick<Game, "id">): Game {
  return {
    leagueId: "cbb",
    date: "2026-11-02",
    startsAt: "2026-11-02T23:00:00Z",
    status: "scheduled",
    network: "",
    venue: { name: "Arena", city: "Town" },
    away: { team: club("cbb-2514", "Miami"), record: { wins: 0, losses: 0 } },
    home: { team: club("cbb-127", "Michigan State"), record: { wins: 0, losses: 0 }, rank: 6 },
    markets: MARKETS,
    ...partial,
  };
}

describe("collegeSlateStandOuts", () => {
  it("calls out a ranked club and a missing line, and names the game", () => {
    const ranked = game({ id: "cbb-2514-cbb-127" });
    const unlined = game({
      id: "cbb-2390-cbb-57",
      startsAt: "2026-11-02T20:00:00Z",
      away: { team: club("cbb-2390", "Miami"), record: { wins: 0, losses: 0 }, rank: 14 },
      home: { team: club("cbb-57", "Florida"), record: { wins: 0, losses: 0 }, rank: 1 },
      markets: null,
    });
    const found = collegeSlateStandOuts([ranked, unlined], links);
    expect(found.find((item) => item.id === "rank:cbb-2514-cbb-127:cbb-127")).toMatchObject({
      tone: "good",
      figure: "#6",
      href: links.game("cbb-2514-cbb-127", "odds"),
      targets: [standOutTargets.team("cbb-127")],
    });
    expect(found.find((item) => item.id === "line:cbb-2390-cbb-57")).toMatchObject({
      tone: "bad",
      figure: "None",
      text: "14 MIA @ 1 FLO · No line was saved before tip",
      targets: [standOutTargets.line("cbb-2390-cbb-57")],
    });
    expect(found.some((item) => item.id.startsWith("rest:") || item.id.startsWith("top25:"))).toBe(false);
  });

  it("leaves an unranked lined game with nothing to say", () => {
    const plain = game({
      id: "plain",
      home: { team: club("cbb-1", "Home"), record: { wins: 1, losses: 0 } },
    });
    expect(collegeSlateStandOuts([plain], links)).toEqual([]);
  });
});
