import { describe, expect, it } from "vitest";
import type { LogFilterChoice, LogGame } from "../logFilters";
import { applyQuery } from "./applyQuery";
import { seasonsWithData } from "./coverage";
import { parseQuery } from "./parse";

const base: LogFilterChoice = { scope: [2026], count: 10, chips: [], rankWindow: "all" };
const mates = [{ id: "derrick-white", name: "Derrick White" }];
const apply = (query: string, choice: Partial<LogFilterChoice> = {}, seasons: (2024 | 2025 | 2026)[] = [2024, 2025, 2026]) => applyQuery({ ...base, ...choice }, parseQuery(query, { mates, tonight: "MIA" }), seasons);

describe("applyQuery", () => {
  it("adds to what is on, with the seasons and count", () => {
    const { choice, added } = apply("away vs top 10 defense last 20 all seasons", { chips: ["b2b"] });
    expect(choice).toEqual({ scope: [2024, 2025, 2026], count: 20, chips: ["b2b", "away", "defRtg:1~10"], rankWindow: "all" });
    expect(added).toEqual(["away", "defRtg:1~10"]);
  });

  it("names the opposite it replaces", () => {
    expect(apply("away", { chips: ["home"] })).toMatchObject({ choice: { chips: ["away"] }, replaced: [{ from: "home", to: "away" }] });
    expect(apply("without white", { chips: ["with:derrick-white"] }).replaced).toEqual([{ from: "with:derrick-white", to: "out:derrick-white" }]);
    expect(apply("30+ min", { chips: ["min:20~"] }).replaced).toEqual([{ from: "min:20~", to: "min:30~" }]);
    expect(apply("30+ min", { chips: ["min:~"] }).replaced).toEqual([]);
  });

  it("never turns a filter off, and a bare name keeps the range already set", () => {
    expect(apply("away", { chips: ["away"] })).toMatchObject({ choice: { chips: ["away"] }, added: ["away"], replaced: [] });
    expect(apply("minutes", { chips: ["min:30~"] }).choice.chips).toEqual(["min:30~"]);
  });

  it("does not turn on a season he has no games in", () => {
    expect(apply("24/25", {}, [2026])).toMatchObject({ choice: { scope: [2026] }, missingSeasons: [2024] });
    expect(apply("24/25 25/26", {}, [2025, 2026])).toMatchObject({ choice: { scope: [2025] }, missingSeasons: [2024] });
  });
});

describe("seasonsWithData", () => {
  it("names the seasons that can answer a range", () => {
    const game = (drives: number | null) => ({ drives, oppRanks: { dvp: null }, teammatesOut: [], isHome: true, opponentAbbr: "BOS", restDays: 1 }) as unknown as LogGame;
    const logs = [{ year: 2024 as const, games: [game(null)] }, { year: 2025 as const, games: [game(null), game(3)] }];
    expect(seasonsWithData("drives:5~", logs, "all")).toEqual([2025]);
    expect(seasonsWithData("home", logs, "all")).toBeNull();
  });
});
