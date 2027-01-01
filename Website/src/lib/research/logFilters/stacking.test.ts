import { describe, expect, it } from "vitest";
import { PLAY_TYPE_KEYS, type PlayTypeKey } from "../playTypeRanks";
import { FILTER_RANK_KEYS, packFilterRanks, packRanks, type FilterRanks } from "../oppFilterRanks";
import { applyLogFilters, chipKey, parseLogFilters, RANGE_DEFS, serializeLogFilters, setChipRange, SPLIT_DEFS, toggleChip, availableChips, suggestedChips, unansweredGames, openEnds, tonightRanks, withRankWindow, type LogFilterChoice, type LogGame, type SeasonScope } from "../logFilters";

type Row = LogGame & { pts: number; reb: number; ast: number; threes: number; fgm: number };

/** A steady spread of made-up figures, so every filter has games on both sides of it. */
const pick = (seed: number, size: number) => Math.abs(Math.imul(seed + 17, 2654435761) >> 7) % size;

function season(year: number): Row[] {
  return Array.from({ length: 60 }, (_, index) => {
    const at = year * 100 + index;
    const n = (salt: number, size: number) => pick(at * 31 + salt * 7919, size);
    const blank = index % 13 === 0;
    return {
      id: `${year}-${String(index).padStart(2, "0")}`,
      date: `${year}-11-${index}`,
      opponentAbbr: ["BOS", "MIA", "DEN", "NYK"][n(1, 4)]!,
      isHome: n(2, 2) === 0,
      restDays: n(3, 3),
      postseason: n(4, 4) === 0,
      teamScore: blank ? null : 90 + n(5, 50),
      oppScore: blank ? null : 90 + n(6, 50),
      min: 15 + n(7, 25), pts: n(8, 40), ast: n(9, 12), reb: n(10, 14), threes: 0,
      fgm: n(11, 10), fga: blank ? 0 : 10 + n(12, 12), fg3m: n(13, 6), fg3a: n(14, 12), fta: n(15, 10), pf: n(16, 6),
      usg: blank ? null : 15 + n(17, 20),
      drives: blank ? null : n(18, 20),
      timeOfPoss: blank ? null : n(19, 80) / 10,
      teammatesOut: n(20, 3) === 0 ? ["derrick-white"] : [],
      teammatesWith: n(20, 3) === 0 ? [] : ["derrick-white"],
      oppRanks: { dvp: blank ? null : 1 + n(21, 30) },
      ranks: blank ? undefined : packFilterRanks(Object.fromEntries(FILTER_RANK_KEYS.map((key, k) => [key, 1 + n(30 + k, 30)])) as FilterRanks),
      playRanks: blank ? undefined : packRanks(PLAY_TYPE_KEYS, Object.fromEntries(PLAY_TYPE_KEYS.map((key, k) => [key, 1 + n(50 + k, 30)])) as Record<PlayTypeKey, number>),
    };
  });
}

const logs: Record<number, Row[]> = { 2024: season(2024), 2025: season(2025), 2026: season(2026) };
const SCOPES = [[2024], [2025], [2026], [2024, 2025], [2024, 2026], [2025, 2026], [2024, 2025, 2026]] as unknown as SeasonScope[];
const BOUNDS: Record<string, string> = { min: "28~", pts: "20~", ast: "~6", reb: "5~10", usg: "25~", fg: "40~", fga: "14~", fg3a: "5~", fg3m: "~3", fta: "4~", pf: "~3", drives: "8~", poss: "3.5~", margin: "1~", total: "220~" };
const TOKENS = [...SPLIT_DEFS.map((def) => def.id), "opp:BOS", "out:derrick-white", ...RANGE_DEFS.map((def) => `${def.id}:${def.range === "rank" ? "5~22" : BOUNDS[def.id]}`)];

const keep = (chips: readonly string[], scope: SeasonScope, count: LogFilterChoice["count"] = "all") =>
  applyLogFilters(logs[2026]!, logs[2025]!, [], { scope, count, chips }, logs[2024]!).games.map((game) => game.id);
const both = (a: readonly string[], b: readonly string[]) => a.filter((id) => b.includes(id));
const opposite = (a: string, b: string) => SPLIT_DEFS.some((def) => def.id === a && a !== b && def.family.includes(b));

describe("stacked filters", () => {
  it("gives every filter a game that matches and one that does not", () => {
    for (const token of TOKENS) {
      const kept = keep([token], [2024, 2025, 2026]);
      expect(kept.length, token).toBeGreaterThan(0);
      expect(kept.length, token).toBeLessThan(180);
    }
  });

  it("leaves out a game with no figure once a range is set, and keeps it while the range is open", () => {
    const blanks = ["dvp", "defRtg", "usg", "fg", "drives", "poss", "margin", "total", ...PLAY_TYPE_KEYS];
    for (const id of blanks) {
      const wide = id === "margin" ? "-99~" : "0~";
      expect(keep([`${id}:~`], [2026]), id).toHaveLength(60);
      expect(keep([RANGE_DEFS.find((def) => def.id === id)!.range === "rank" ? `${id}:1~29` : `${id}:${wide}`], [2026]), id).not.toContain("2026-00");
    }
    expect(keep(["dvp:1~30"], [2026])).toHaveLength(60);
  });

  it("keeps exactly the games both filters keep, for every pair and every mix of seasons", () => {
    for (const scope of SCOPES) {
      const alone = new Map(TOKENS.map((token) => [token, keep([token], scope)]));
      TOKENS.forEach((a, index) => {
        for (const b of TOKENS.slice(index + 1)) {
          if (opposite(a, b)) continue;
          const want = both(alone.get(a)!, alone.get(b)!);
          expect(keep([a, b], scope), `${a} & ${b} in ${scope.join("+")}`).toEqual(want);
          expect(keep([b, a], scope, 10)).toEqual(want.slice(-10));
        }
      });
    }
  });

  it("stacks three and four filters in any order", () => {
    for (let seed = 0; seed < 300; seed++) {
      const chosen = [...new Set([0, 1, 2, ...(seed % 2 ? [3] : [])].map((salt) => TOKENS[pick(seed * 97 + salt * 1009, TOKENS.length)]!))].filter((token, index, all) => !all.slice(0, index).some((other) => opposite(other, token)));
      const scope = SCOPES[seed % SCOPES.length]!;
      const want = chosen.map((token) => keep([token], scope)).reduce(both);
      expect(keep(chosen, scope), chosen.join(" & ")).toEqual(want);
      expect(keep([...chosen].reverse(), scope)).toEqual(want);
    }
  });

  it("never loses a match when a season is added", () => {
    for (const token of TOKENS) for (const scope of SCOPES) expect(keep([token], [2024, 2025, 2026]), token).toEqual(expect.arrayContaining(keep([token], scope)));
    const opened = toggleChip({ scope: [2026], count: "all", chips: [] }, "pts");
    expect(opened.chips).toEqual(["pts:~"]);
    expect(keep(opened.chips, [2024, 2025, 2026])).toHaveLength(180);
  });

  it("saves a stat handle at the end of its scale as open", () => {
    const scale = { lo: 15, hi: 39 };
    expect(openEnds("min", 15, 30, scale)).toEqual([null, 30]);
    expect(openEnds("min", 28, 39, scale)).toEqual([28, null]);
    expect(openEnds("dvp", 1, 10, { lo: 1, hi: 30 })).toEqual([1, 10]);
    expect(setChipRange({ scope: [2026], count: 10, chips: ["dvp:1~10"] }, "dvp", 1, 30).chips).toEqual(["dvp:~"]);
  });

  it("survives the address, old links included", () => {
    for (const token of TOKENS) expect(parseLogFilters(serializeLogFilters({ scope: [2024, 2026], count: 20, chips: [token] })).chips, token).toEqual([token]);
    expect(parseLogFilters(serializeLogFilters({ scope: [2026], count: 10, chips: ["iso:~"] })).chips).toEqual(["iso:~"]);
    expect(parseLogFilters("dvp:1~30,min:18~36").chips).toEqual(["dvp:~", "min:18~36"]);
  });

  it("counts games left out only for having no figure", () => {
    const left = unansweredGames(logs[2026]!, ["usg:25~", "home"]);
    expect(left.ids).toEqual(["usg"]);
    expect(left.count).toBe(logs[2026]!.filter((game) => game.usg === null && game.isHome).length);
    expect(unansweredGames(logs[2026]!, ["usg:~"]).count).toBe(0);
  });

  it("keeps a chip that is on when the seasons cannot answer it, and says so", () => {
    const bare = logs[2026]!.map((game) => ({ ...game, playRanks: undefined, postseason: false }));
    expect(availableChips(bare).some((chip) => chip.id === "iso" || chip.id === "playoffs")).toBe(false);
    const kept = availableChips(bare, null, ["iso:1~10", "playoffs"]);
    expect(kept.find((chip) => chip.id === "iso")?.noData).toBe(true);
    expect(kept.some((chip) => chip.id === "playoffs")).toBe(true);
  });

  it("lists Suggested in the chosen order, and the three ranking sections", () => {
    const chips = availableChips(logs[2026]!, "BOS");
    expect(suggestedChips(chips, "BOS").map((chip) => chip.label)).toEqual(["Minutes", "Def vs Position", "H2H", "Def vs PnR Ball Handler", "Opp Pace", "Opp DefRtg", "USG%", "FGA", "Def vs Pull Up", "Def vs Restricted Area"]);
    const under = (section: string) => chips.filter((chip) => chip.section === section).map((chip) => chip.label);
    expect(under("defense")).toEqual(["Def vs Position", "DefRtg", "Pull Up", "Pace", "3PT Att Allowed", "FT Att Allowed"]);
    expect(under("play")).toEqual(["PnR Ball Handler", "Isolation", "Transition", "Spot Up", "Handoff", "Post Up", "Putback", "Off Screen"]);
    expect(under("zone")).toEqual(["Above the Break", "Mid Range", "Paint non-RA", "Restricted Area"]);
  });

  it("leaves play types on the whole season when the ranking window changes", () => {
    const game = { ...logs[2026]![1]!, rankWindows: { l5: { dvp: 2 }, l10: { dvp: 3 }, l15: { dvp: 4 } } };
    const all = tonightRanks(game, "all");
    const recent = tonightRanks(game, "l5");
    expect(recent.dvp).toBe(2);
    expect(recent.defRtg).toBeNull();
    for (const key of PLAY_TYPE_KEYS) expect(recent[key]).toBe(all[key]);
    expect(withRankWindow(game, "l10").playRanks).toBe(game.playRanks);
    expect(new Set(TOKENS.map(chipKey)).size).toBe(TOKENS.length);
  });
});
