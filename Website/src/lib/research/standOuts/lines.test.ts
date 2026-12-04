import { beforeAll, describe, expect, it } from "vitest";
import { getGame, getGameLines } from "@/data/repository";
import type { Game, GameLineOffer, GameLines } from "@/data/types";
import { lineStandOuts } from "./lines";
import { STAND_OUT_LIMIT } from "./standOut";

let game: Game;
let lines: GameLines;

beforeAll(async () => {
  game = (await getGame("nba", "nyk-bos"))!;
  lines = (await getGameLines("nba", "nyk-bos"))!;
});

/** The real spread offers with the records and best-line flags a test needs, and every other market removed. */
function spreadOnly(away: Partial<GameLineOffer> & { record: [number, number] }, home: Partial<GameLineOffer> & { record: [number, number] }): GameLines {
  const offer = (base: GameLineOffer, { record, ...rest }: Partial<GameLineOffer> & { record: [number, number] }): GameLineOffer => ({
    ...base,
    isBest: false,
    ...rest,
    trend: { wins: record[0], losses: record[1], label: "ATS" },
  });
  return { ...lines, spread: [offer(lines.spread[0], away), offer(lines.spread[1], home)], total: [], derivatives: [], moneyline: [] };
}

function teamOf(offer: GameLineOffer): string {
  return offer.side === "away" ? game.away.team.id : game.home.team.id;
}

describe("lineStandOuts", () => {
  it("judges a record like any other hit rate and words it as Studio's Matchup does", () => {
    const found = lineStandOuts(game, spreadOnly({ record: [11, 9] }, { record: [9, 11] }));
    expect(found.map((item) => [item.subject, item.tone, item.figure, item.text])).toEqual([
      [lines.spread[0].title, "good", "55%", "covered in 11 of 20 games this season"],
      [lines.spread[1].title, "bad", "45%", "covered in 9 of 20 games this season"],
    ]);
    expect(found[0].targets).toEqual([`offer:${lines.spread[0].id}`, `team:${teamOf(lines.spread[0])}`]);
  });

  it("says nothing about an even record or a short one", () => {
    expect(lineStandOuts(game, spreadOnly({ record: [6, 6] }, { record: [4, 0] }))).toEqual([]);
  });

  it("calls out the best line for a market whose record says nothing", () => {
    const found = lineStandOuts(game, spreadOnly({ record: [6, 6], isBest: true, price: -108, book: "FD" }, { record: [6, 6] }));
    expect(found).toEqual([
      expect.objectContaining({ tone: "good", subject: lines.spread[0].title, figure: "-108", text: "Best line for that market" }),
    ]);
  });

  it("lists an offer once: a record that stands out speaks for it, best line or not", () => {
    const strong = lineStandOuts(game, spreadOnly({ record: [8, 3], isBest: true, price: 105, book: "DK" }, { record: [6, 6] }));
    expect(strong).toHaveLength(1);
    expect(strong[0]).toMatchObject({ tone: "good", figure: "73%", text: "covered in 8 of 11 games this season" });

    const weak = lineStandOuts(game, spreadOnly({ record: [5, 7], isBest: true, price: -105, book: "PIN" }, { record: [6, 6] }));
    expect(weak).toEqual([expect.objectContaining({ tone: "bad", figure: "42%", text: "covered in 5 of 12 games this season" })]);
  });

  it("stays within the limit on a full set of lines and never links away from the page", () => {
    const found = lineStandOuts(game, lines);
    expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    expect(found.every((item) => item.href === null)).toBe(true);
  });
});
