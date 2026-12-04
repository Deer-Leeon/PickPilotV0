import { describe, expect, it } from "vitest";
import type { Game, MarketSide } from "@/data/types";
import { broadcastLinks } from "@/lib/routes";
import { priceCallStandOuts } from "./priceCalls";
import { FIGURE_MAX_LENGTH } from "./standOut";
import { standOutTargets } from "./targets";

const links = broadcastLinks("nba");

function side(line: number | null, price: number): MarketSide {
  return { line, price, book: "FD", isBest: false };
}

function game(homeSpread: number | null, moneyline: { away: number; home: number }): Game {
  const team = (abbr: string) => ({ id: abbr.toLowerCase(), abbr }) as Game["home"]["team"];
  return {
    id: "nyk-bos",
    away: { team: team("NYK"), record: { wins: 1, losses: 1 } },
    home: { team: team("BOS"), record: { wins: 1, losses: 1 } },
    markets: {
      spread: { away: side(homeSpread === null ? null : -homeSpread, -110), home: side(homeSpread, -110) },
      moneyline: { away: side(null, moneyline.away), home: side(null, moneyline.home) },
      total: { over: side(220, -110), under: side(220, -110) },
    },
  } as Game;
}

describe("priceCallStandOuts", () => {
  it("calls a lopsided favourite a concern, pointing at its moneyline", () => {
    const [call] = priceCallStandOuts([game(-9.5, { away: 320, home: -400 })], links);
    expect(call).toMatchObject({
      id: "nyk-bos:price-call",
      tone: "bad",
      subject: "BOS moneyline",
      figure: "80%",
      href: links.game("nyk-bos", "odds"),
      targets: [standOutTargets.offer("nyk-bos:moneyline:home"), standOutTargets.team("bos")],
    });
    expect(call!.text.startsWith("NYK @ BOS · ")).toBe(true);
  });

  it("calls a near coin flip a positive, pointing at the favourite's spread", () => {
    const [call] = priceCallStandOuts([game(1.5, { away: -125, home: 105 })], links);
    expect(call).toMatchObject({ tone: "good", subject: "NYK @ BOS", figure: "1.5", targets: [standOutTargets.offer("nyk-bos:spread:away"), standOutTargets.team("nyk")] });
    expect(priceCallStandOuts([game(0, { away: -110, home: -110 })], links)[0]?.figure).toBe("PK");
  });

  it("says nothing about an ordinary game", () => {
    expect(priceCallStandOuts([game(-4.5, { away: 160, home: -190 })], links)).toEqual([]);
  });

  it("never reads a missing price or line as zero", () => {
    expect(priceCallStandOuts([game(null, { away: 0, home: -400 })], links)).toEqual([]);
    expect(priceCallStandOuts([game(-1, { away: 0, home: 0 })], links)[0]?.tone).toBe("good");
  });

  it("keeps every figure short enough for the panel", () => {
    const calls = priceCallStandOuts([game(-15, { away: 1200, home: -5000 }), game(0, { away: -110, home: -110 })], links);
    for (const call of calls) expect(call.figure!.length).toBeLessThanOrEqual(FIGURE_MAX_LENGTH);
  });
});
