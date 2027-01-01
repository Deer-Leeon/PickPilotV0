import { describe, expect, it } from "vitest";
import { parseQuery } from "./parseQuery";

const today = "2026-12-30"; // a Wednesday
const parse = (query: string) => parseQuery(query, { today });

describe("parseQuery", () => {
  it("takes a stat out of the query", () => {
    expect(parse("tatum assists")).toMatchObject({ names: ["tatum"], stat: "AST" });
    expect(parse("jokic reb").stat).toBe("REB");
    expect(parse("curry 3s").stat).toBe("3PM");
    expect(parse("luka pra").stat).toBe("PRA");
    expect(parse("luka p+r").stat).toBe("PR");
    expect(parse("luka points and assists").stat).toBe("PA");
    expect(parse("tatum asists").stat).toBe("AST");
  });

  it("reads samples", () => {
    expect(parse("tatum l5")).toMatchObject({ names: ["tatum"], sample: "l5", chips: [{ kind: "sample", label: "Last 5", without: "tatum" }] });
    expect(parse("celtics last 20")).toMatchObject({ names: ["celtics"], sample: "l20" });
    expect(parse("celtics last 15 games")).toMatchObject({ names: ["celtics"], sample: "l15" });
    expect(parse("hot threes season")).toMatchObject({ names: [], hot: true, stat: "3PM", sample: "season" });
    expect(parse("tatum this season").sample).toBe("season");
    expect(parse("tatum sesaon").sample).toBe("season");
    expect(parse("tatum").sample).toBeNull();
  });

  it("reads positions, status and hot", () => {
    expect(parse("celtics guards")).toMatchObject({ names: ["celtics"], position: "guards" });
    expect(parse("point guards").position).toBe("guards");
    expect(parse("centers").position).toBe("bigs");
    expect(parse("live").status).toBe("live");
    expect(parse("hot threes")).toMatchObject({ hot: true, stat: "3PM", names: [] });
  });

  it("reads days", () => {
    expect(parse("lakers tomorrow").day).toBe("2026-12-31");
    expect(parse("knicks friday").day).toBe("2027-01-01");
    expect(parse("celtics dec 10").day).toBe("2026-12-10");
    expect(parse("celtics 12/10").day).toBe("2026-12-10");
    expect(parse("jan 5").day).toBe("2027-01-05");
    expect(parse("feb 31").day).toBeNull();
  });

  it("splits a matchup", () => {
    expect(parse("celtics vs bulls").sides).toEqual([["celtics"], ["bulls"]]);
    expect(parse("lakers @ heat").sides).toEqual([["lakers"], ["heat"]]);
    expect(parse("bos-chi")).toMatchObject({ names: ["bos", "chi"], sides: null });
  });

  it("gives each part a chip that removes it", () => {
    expect(parse("tatum assists tomorrow").chips).toEqual([
      { kind: "stat", label: "Assists", without: "tatum tomorrow" },
      { kind: "day", label: "Tomorrow", without: "tatum assists", dated: "tatum assists dec 31", datedWithoutStat: "tatum dec 31" },
    ]);
  });

  it("keeps a lone word that is also a name", () => {
    const isName = (word: string) => word === "friday";
    expect(parseQuery("friday", { today, isName })).toMatchObject({ names: ["friday"], day: null });
    expect(parseQuery("knicks friday", { today, isName }).day).toBe("2027-01-01");
  });
});
