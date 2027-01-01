import { describe, expect, it } from "vitest";
import { STAT_FAMILIES, STAT_IDS } from "@/lib/research/stats";
import { holdOrder, keptQuery, keptResults, readSlateQuery, resultPlayers, typedStat, withoutStat } from "./keptSearch";
import { context, DATE, index, rows, teams, tiles } from "./knownSlate";
import { parseQuery } from "./parseQuery";
import { buildSlateIndex } from "./slateIndex";
import { searchSlate } from "./slateSearch";

const read = (text: string) => readSlateQuery(index, text, DATE);
const ids = (results: ReturnType<typeof searchSlate>) => results.sections.flatMap((section) => section.hits.map((hit) => hit.key));

describe("stat words", () => {
  it("reads every word of every stat", () => {
    for (const stat of STAT_IDS) for (const word of STAT_FAMILIES[stat].words) expect(parseQuery(`tatum ${word}`, { today: DATE }).stat, word).toBe(stat);
  });

  it("finds the sum of two typed stats", () => {
    expect(read("tatum steals blocks").stat).toBe("SB");
    expect(read("tatum points rebounds assists").stat).toBe("PRA");
    expect(read("tatum double double").stat).toBe("DD");
  });
});

describe("kept search", () => {
  it("takes a typed stat out when something else is left", () => {
    expect(typedStat(read("tatum steals"), ["PTS"])).toBeNull();
    expect(typedStat(read("tatum assists"), ["AST"])).toBe("AST");
    expect(keptQuery(read("tatum assists"), "tatum assists", false)).toBe("tatum");
    expect(keptQuery(read("assists"), "assists", false)).toBe("assists");
    expect(withoutStat(read("assists"))).toBeNull();
  });

  it("writes a relative day as a date before moving", () => {
    expect(keptQuery(read("fox tomorrow"), "fox tomorrow", false)).toBe("fox tomorrow");
    expect(keptQuery(read("fox tomorrow"), "fox tomorrow", true)).toBe("fox dec 10");
    expect(keptQuery(read("fox assists tomorrow"), "fox assists tomorrow", true)).toBe("fox dec 10");
    expect(parseQuery("fox dec 10", { today: "2026-12-10" }).day).toBe("2026-12-10");
  });

  it("holds the order after a pick", () => {
    const first = keptResults(index, "brown", context, 0, null);
    const last = resultPlayers(first).at(-1)!;
    const after = { ...context, openGameId: last.gameId, recent: [{ kind: "player" as const, id: last.id }] };
    expect(ids(searchSlate(index, "brown", after))).not.toEqual(ids(first));
    expect(ids(keptResults(index, "brown", after, 0, holdOrder("brown", DATE, first)))).toEqual(ids(first));
    expect(ids(keptResults(index, "brown", after, 0, holdOrder("brown", "2026-12-08", first)))).toEqual(ids(first));
  });

  it("shows more past the cap", () => {
    const many = Array.from({ length: 30 }, (_, at) => ({ ...rows[0]!, id: `p${at}`, name: `Player ${"abcdefghijklmnopqrstuvwxyz"[at % 26]}${at > 25 ? "x" : ""}` }));
    const big = buildSlateIndex({ date: DATE, games: tiles, rows: many, teams, index: null });
    const capped = searchSlate(big, "player", context);
    expect(capped.hidden).toBeGreaterThan(0);
    expect(searchSlate(big, "player", context, 40).hidden).toBe(0);
    const held = keptResults(big, "player", context, 40, holdOrder("player", DATE, capped));
    expect(ids(held).slice(0, ids(capped).length)).toEqual(ids(capped));
    expect(held.hidden).toBe(0);
  });

  it("lists players for a new stat nobody has a line for", () => {
    expect(resultPlayers(searchSlate(index, "fouls", { ...context, offered: STAT_IDS }))[0]?.stat).toBe("PF");
    expect(searchSlate(index, "tatum fouls", { ...context, offered: ["PTS"] }).chips).toEqual([]);
  });
});
