import { describe, expect, it } from "vitest";
import { context, DATE, index, rows, teams, tiles } from "./knownSlate";
import { emphasize } from "./normalize";
import { buildSlateIndex } from "./slateIndex";
import { recentHits, recentOf, searchSlate, type PlayerHit, type SlateContext } from "./slateSearch";

const search = (query: string, more: Partial<SlateContext> = {}) => searchSlate(index, query, { ...context, ...more });
const hits = (query: string, more?: Partial<SlateContext>) => search(query, more).sections.flatMap((section) => section.hits);
const titles = (query: string, more?: Partial<SlateContext>) => hits(query, more).map((hit) => hit.title);
const top = (query: string, more?: Partial<SlateContext>) => hits(query, more)[0]!;

describe("searchSlate names", () => {
  it.each([
    ["tatum jay", "Jayson Tatum"],
    ["j brown", "Jaylen Brown"],
    ["jaylen celtics", "Jaylen Brown"],
    ["jokich", "Nikola Jokic"],
    ["donchich", "Luka Doncic"],
    ["wembenyama", "Victor Wembanyama"],
    ["antetokunmpo", "Giannis Antetokounmpo"],
    ["deaaron", "De'Aaron Fox"],
    ["gilgeous", "Shai Gilgeous-Alexander"],
    ["sga", "Shai Gilgeous-Alexander"],
    ["kat", "Karl-Anthony Towns"],
    ["wemby", "Victor Wembanyama"],
    ["greek freak", "Giannis Antetokounmpo"],
    ["bron", "LeBron James"],
    ["chef curry", "Stephen Curry"],
  ])("%s finds %s", (query, name) => expect(top(query).title).toBe(name));

  it.each([
    ["sixers", "Knicks @ 76ers"],
    ["philly", "Knicks @ 76ers"],
    ["ny", "Knicks @ 76ers"],
    ["dubs", "Warriors @ Bucks"],
    ["gs", "Warriors @ Bucks"],
    ["bos chi", "Celtics @ Bulls"],
    ["bos-chi", "Celtics @ Bulls"],
    ["celtics vs bulls", "Celtics @ Bulls"],
    ["bulls at celtics", "Celtics @ Bulls"],
  ])("%s finds %s", (query, name) => expect(top(query).title).toBe(name));

  it("marks the matched letters", () => {
    const player = top("tat");
    expect(emphasize(player.title, player.spans)).toContainEqual({ text: "Tat", hit: true });
    const game = top("bulls");
    expect(emphasize(game.title, game.spans)).toContainEqual({ text: "Bulls", hit: true });
  });
});

describe("searchSlate queries", () => {
  it("shows the stat asked for", () => {
    const hit = top("tatum assists") as PlayerHit;
    expect(hit.stat).toBe("AST");
    expect(hit.row).toMatchObject({ stat: "AST", line: 6.5 });
    expect((top("jokic reb") as PlayerHit).row?.stat).toBe("REB");
    expect((top("luka pra") as PlayerHit).row?.stat).toBe("PRA");
    expect(top("curry 3s")).toMatchObject({ title: "Stephen Curry", stat: "3PM", row: null });
    expect((top("tatum", { stat: "REB" }) as PlayerHit)).toMatchObject({ stat: null, row: { stat: "REB" } });
  });

  it("carries the sample asked for", () => {
    expect(top("tatum l5")).toMatchObject({ title: "Jayson Tatum", sample: "l5", row: { total: 5 } });
    expect(search("l5").sample).toBe("l5");
    expect(titles("l5")).toContain("Jayson Tatum");
  });

  it("finds a player against a club", () => {
    expect(top("tatum vs lakers")).toMatchObject({ title: "Jayson Tatum", date: "2026-12-10", gameId: "lal-bos", tonight: false });
    expect(top("tatum vs bulls")).toMatchObject({ title: "Jayson Tatum", tonight: true });
  });

  it("narrows to a group", () => {
    expect(titles("celtics guards")).toEqual(["Jaylen Brown", "Derrick White"]);
    expect(titles("centers")).toEqual(["Nikola Jokic", "Nikola Vucevic", "Neemias Queta Jr."]);
    expect(titles("live")).toEqual(["Celtics @ Bulls"]);
    expect(titles("hot").slice(0, 3)).toEqual(["Derrick White", "Jayson Tatum", "Nikola Jokic"]);
    expect(titles("hot")).not.toContain("Neemias Queta Jr.");
  });

  it("looks on another day", () => {
    expect(top("lakers tomorrow")).toMatchObject({ title: "Lakers @ Celtics", date: "2026-12-10" });
    expect(top("knicks friday")).toMatchObject({ date: "2026-12-11" });
    expect(top("celtics dec 12")).toMatchObject({ title: "Bulls @ Celtics" });
    expect(titles("tomorrow")).toEqual(["Lakers @ Celtics", "Spurs @ Thunder"]);
    expect(search("knicks tomorrow")).toMatchObject({ sections: [], suggestions: [] });
  });
});

describe("searchSlate ranking", () => {
  it("puts the strongest first, then groups the rest", () => {
    const { sections } = search("celtics");
    expect(sections.map((section) => section.heading)).toEqual(["Top result", "Players"]);
    expect(sections[0]!.hits[0]!.title).toBe("Celtics @ Bulls");
    expect(search("james").sections.map((section) => section.heading)).toEqual(["Top result", "Other nights"]);
  });

  it("ranks a whole name over a prefix, even on another night", () => {
    expect(top("bron").title).toBe("LeBron James");
  });

  it("leaves out misspellings beside several words that fit", () => {
    expect(titles("j brown")).toEqual(["Jaylen Brown"]);
  });

  it("leads with players on a single letter", () => {
    expect(top("c").title).toBe("Coby White");
    expect(titles("j")).not.toContain("Neemias Queta Jr.");
    expect(top("queta jr").title).toBe("Neemias Queta Jr.");
  });

  it("breaks ties by tonight, the open game, recent picks and minutes", () => {
    expect(titles("james")).toEqual(["Bronny James", "LeBron James"]);
    expect(titles("brown")).toEqual(["Jaylen Brown", "Bruce Brown"]);
    expect(top("brown", { openGameId: "den-lal" }).title).toBe("Bruce Brown");
    expect(top("brown", { recent: [{ kind: "player", id: "bruce-brown" }] }).title).toBe("Bruce Brown");
  });

  it("opens an off-night player on his next game or his latest, and leaves out who never appeared", () => {
    expect(top("wembanyama")).toMatchObject({ date: "2026-12-10", detail: "SAS @ OKC · Thu Dec 10" });
    expect(top("curry")).toMatchObject({ date: "2026-12-07" });
    expect(titles("retired brown")).not.toContain("Retired Brown");
  });
});

describe("searchSlate misses", () => {
  it("drops a word that matches nothing", () => {
    const found = search("tatum xqzv");
    expect(found.dropped).toEqual(["xqzv"]);
    expect(found.sections[0]!.hits[0]!.title).toBe("Jayson Tatum");
  });

  it("offers the closest names when nothing matches", () => {
    const found = search("tadom");
    expect(found.sections).toEqual([]);
    expect(found.suggestions).toContain("Jayson Tatum");
    expect(search("zzzzzzzzzz")).toMatchObject({ sections: [], suggestions: [] });
  });

  it("searches the night alone before the index loads", () => {
    const alone = buildSlateIndex({ date: DATE, games: tiles, rows, teams, index: null });
    expect(searchSlate(alone, "tatum", context).sections[0]!.hits[0]!.title).toBe("Jayson Tatum");
    expect(searchSlate(alone, "wembanyama", context).sections).toEqual([]);
  });

  it("brings back recent picks", () => {
    const recent = [{ kind: "player", id: "victor-wembanyama" }, { kind: "team", id: "chi" }, { kind: "player", id: "gone" }] as const;
    expect(recentHits(index, { ...context, recent }).map((hit) => hit.title)).toEqual(["Victor Wembanyama", "Celtics @ Bulls"]);
    expect(recentHits(index, { ...context, recent }).map(recentOf)).toEqual(recent.slice(0, 2));
  });
});
