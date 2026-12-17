import { describe, expect, it } from "vitest";
import {
  teammateSwing,
  applyLogFilters,
  availableChips,
  cellFlags,
  choiceForWindow,
  effectiveChoice,
  exactWindow,
  filteredRate,
  litWindow,
  matchChips,
  parseLogFilters,
  previewChoice,
  serializeLogFilters,
  suggestedChips,
  toggleChip,
  type LogGame,
  type MissedNight,
} from "./logFilters";

type Played = LogGame & { pts: number; reb: number; ast: number; threes: number };

function played(partial: Partial<Played> & Pick<Played, "id" | "date" | "opponentAbbr">): Played {
  return {
    isHome: false,
    restDays: 2,
    min: 32,
    fga: 12,
    usg: 24,
    pts: 20,
    reb: 0,
    ast: 0,
    threes: 0,
    teammatesOut: [],
    oppRanks: { dvp: null },
    ...partial,
  };
}

function miss(partial: Partial<MissedNight> & Pick<MissedNight, "id" | "date" | "opponentAbbr">): MissedNight {
  return { isHome: false, ...partial };
}

describe("log filters", () => {
  const current = [
    played({ id: "a", date: "2026-11-01", opponentAbbr: "BOS", isHome: true, pts: 20 }),
    played({ id: "b", date: "2026-11-03", opponentAbbr: "NYK", isHome: false, restDays: 0, min: 18, pts: 8 }),
    played({ id: "c", date: "2026-11-05", opponentAbbr: "MIA", isHome: true, pts: 22 }),
    played({ id: "d", date: "2026-11-08", opponentAbbr: "BOS", isHome: false, pts: 4 }),
    played({ id: "e", date: "2026-11-10", opponentAbbr: "CHI", isHome: true, min: 28, pts: 16 }),
    played({ id: "f", date: "2026-11-12", opponentAbbr: "DAL", isHome: false, pts: 18 }),
  ];
  const prior = [played({ id: "p", date: "2025-12-01", opponentAbbr: "BOS", isHome: true, pts: 30 })];
  const missed = [
    miss({ id: "m-home", date: "2026-11-06", opponentAbbr: "PHI", isHome: true }),
    miss({ id: "m-away", date: "2026-11-09", opponentAbbr: "DEN", isHome: false }),
  ];

  it("keeps the newest ten of this season when nothing is chosen", () => {
    const drawn = applyLogFilters(current, prior, missed, choiceForWindow("l10", "BOS"));
    expect(drawn.games.map((game) => game.id)).toEqual(["a", "b", "c", "d", "e", "f"]);
    expect(drawn.missed.map((game) => game.id)).toEqual(["m-home", "m-away"]);
    expect(drawn.empty).toBeNull();
    expect(serializeLogFilters(choiceForWindow("l10", "BOS"))).toBeNull();
  });

  it("takes the newest home games, and keeps a home night he missed", () => {
    const drawn = applyLogFilters(current, prior, missed, { scope: "season", count: 10, chips: ["home"] });
    expect(drawn.games.map((game) => game.id)).toEqual(["a", "c", "e"]);
    expect(drawn.missed.map((game) => game.id)).toEqual(["m-home"]);
  });

  it("drops missed nights when the chip needs minutes", () => {
    const drawn = applyLogFilters(current, prior, missed, { scope: "season", count: "all", chips: ["min30"] });
    expect(drawn.games.map((game) => game.id)).toEqual(["a", "c", "d", "f"]);
    expect(drawn.missed).toEqual([]);
  });

  it("reads 2025 on its own, and both seasons together", () => {
    expect(applyLogFilters(current, prior, missed, choiceForWindow("prior", "BOS")).games.map((game) => game.id)).toEqual(["p"]);
    const both = applyLogFilters(current, prior, missed, { scope: "both", count: "all", chips: ["opp:BOS"] });
    expect(both.games.map((game) => game.id)).toEqual(["p", "a", "d"]);
  });

  it("leaves the rate off below five decided games and when nothing matches", () => {
    expect(filteredRate(applyLogFilters(current, prior, missed, { scope: "season", count: 10, chips: ["home"] }).games, "PTS", 15)).toBeNull();
    const none = applyLogFilters(current, prior, missed, { scope: "season", count: 10, chips: ["opp:SAS"] });
    expect(none.games).toEqual([]);
    expect(none.empty).toBe("No matching games.");
    expect(filteredRate(none.games, "PTS", 15)).toBeNull();
  });

  it("prints a rate once five games are decided", () => {
    const games = applyLogFilters(current, prior, missed, { scope: "season", count: "all", chips: [] }).games;
    expect(filteredRate(games, "PTS", 15)).toBeCloseTo(4 / 6);
  });

  it("offers a chip only when a game matches, and suggests tonight's opponent", () => {
    const chips = availableChips(current);
    expect(chips.some((chip) => chip.id === "min30")).toBe(true);
    expect(chips.some((chip) => chip.id === "opp:BOS")).toBe(true);
    expect(chips.some((chip) => chip.id === "opp:SAS")).toBe(false);
    expect(suggestedChips(chips, "BOS").map((chip) => chip.id)).toEqual(["home", "away", "b2b", "min30", "opp:BOS"]);
    expect(matchChips(chips, "b2b").map((chip) => chip.id)).toEqual(["b2b"]);
    expect(matchChips(chips, "bos").map((chip) => chip.id)).toEqual(["opp:BOS"]);
  });

  it("round-trips a custom choice and treats the plain last ten as the window", () => {
    const custom = { scope: "both" as const, count: 20 as const, chips: ["home", "opp:BOS"] };
    expect(parseLogFilters(serializeLogFilters(custom))).toEqual(custom);
    expect(parseLogFilters("nope,n:0,opp:x")).toEqual({ scope: "season", count: 10, chips: [] });
    expect(exactWindow(choiceForWindow("season", "BOS"), "BOS")).toBe("season");
    expect(exactWindow({ scope: "season", count: 10, chips: ["home"] }, "BOS")).toBeNull();
    expect(litWindow({ scope: "season", count: 10, chips: ["home"] }, "BOS")).toBe("l10");
    expect(litWindow({ scope: "season", count: 20, chips: [] }, "BOS")).toBeNull();
    expect(effectiveChoice("l10", null, "BOS")).toEqual(choiceForWindow("l10", "BOS"));
    expect(effectiveChoice("l10", "home", "BOS").chips).toEqual(["home"]);
  });

  it("keeps one chip from a family and carries the others onto another window", () => {
    const home = toggleChip({ scope: "season", count: 10, chips: ["away"] }, "home");
    expect(home.chips).toEqual(["home"]);
    expect(toggleChip(home, "home").chips).toEqual([]);
    const preview = previewChoice("h2h", home, "NYK");
    expect(preview).toMatchObject({ scope: "both", count: "all" });
    expect(preview.chips).toEqual(["home", "opp:NYK"]);
    const headToHead = choiceForWindow("h2h", "BKN");
    expect(previewChoice("l10", headToHead, "BKN")).toEqual(choiceForWindow("l10", "BKN"));
    expect(previewChoice("season", headToHead, "BKN")).toEqual(choiceForWindow("season", "BKN"));
    expect(previewChoice("prior", { scope: "season", count: 10, chips: ["home", "opp:BKN"] }, "BKN")).toEqual({
      scope: "prior",
      count: "all",
      chips: ["home"],
    });
    expect(previewChoice("season", { scope: "season", count: 10, chips: ["opp:NYK"] }, "BKN").chips).toEqual(["opp:NYK"]);
  });

  it("keeps a game only when every chosen teammate sat, and drops a night he missed", () => {
    const games = [
      played({ id: "with", date: "2026-11-01", opponentAbbr: "BOS", pts: 20 }),
      played({ id: "also", date: "2026-11-02", opponentAbbr: "BOS", pts: 10 }),
      played({ id: "white", date: "2026-11-03", opponentAbbr: "NYK", teammatesOut: ["derrick-white"], pts: 30 }),
      played({ id: "both", date: "2026-11-05", opponentAbbr: "MIA", teammatesOut: ["derrick-white", "jrue-holiday"], pts: 8 }),
      played({ id: "again", date: "2026-11-08", opponentAbbr: "CHI", teammatesOut: ["derrick-white"], pts: 28 }),
    ];
    const one = applyLogFilters(games, [], missed, { scope: "season", count: "all", chips: ["out:derrick-white"] });
    expect(one.games.map((game) => game.id)).toEqual(["white", "both", "again"]);
    expect(one.missed).toEqual([]);
    const pair = toggleChip({ scope: "season", count: "all", chips: ["out:derrick-white"] }, "out:jrue-holiday");
    expect(pair.chips).toEqual(["out:derrick-white", "out:jrue-holiday"]);
    expect(applyLogFilters(games, [], missed, pair).games.map((game) => game.id)).toEqual(["both"]);
    expect(teammateSwing(games, "PTS", "derrick-white")).toBe(22 - 15);
    expect(teammateSwing(games, "PTS", "jrue-holiday")).toBeNull();
    expect(parseLogFilters(serializeLogFilters(pair))?.chips).toEqual(["out:derrick-white", "out:jrue-holiday"]);
  });

  it("keeps a game in one opponent-rank band and drops a night with no rank", () => {
    const games = [
      played({ id: "tough", date: "2026-11-01", opponentAbbr: "BOS", oppRanks: { dvp: 4 } }),
      played({ id: "mid", date: "2026-11-03", opponentAbbr: "NYK", oppRanks: { dvp: 16 } }),
      played({ id: "soft", date: "2026-11-05", opponentAbbr: "MIA", oppRanks: { dvp: 24 } }),
      played({ id: "open", date: "2026-11-08", opponentAbbr: "CHI", oppRanks: { dvp: null } }),
    ];
    const soft = applyLogFilters(games, [], missed, { scope: "season", count: "all", chips: ["dvp30"] });
    expect(soft.games.map((game) => game.id)).toEqual(["soft"]);
    expect(soft.missed).toEqual([]);
    const choice = toggleChip({ scope: "season", count: "all", chips: ["dvp10"] }, "dvp30");
    expect(choice.chips).toEqual(["dvp30"]);
    expect(availableChips(games).filter((chip) => chip.group === "ranks").map((chip) => chip.id)).toEqual(["dvp10", "dvp20", "dvp30"]);
    expect(parseLogFilters(serializeLogFilters(choice))?.chips).toEqual(["dvp30"]);
  });

  it("marks a column with the same answers the chips use", () => {
    const game = played({
      id: "a",
      date: "2026-11-01",
      opponentAbbr: "BKN",
      isHome: true,
      restDays: 0,
      min: 31,
      fga: 16,
      usg: 22,
      teammatesOut: ["jayson-tatum"],
      oppRanks: { dvp: 8 },
    });
    const flags = cellFlags(game, false);
    expect(flags["data-home"]).toBe("1");
    expect(flags["data-opp"]).toBe("BKN");
    expect(flags["data-rest"]).toBe("0");
    expect(flags["data-min30"]).toBe("1");
    expect(flags["data-fga15"]).toBe("1");
    expect(flags["data-usg20"]).toBe("1");
    expect(flags["data-usg25"]).toBe("0");
    expect(flags["data-dvp10"]).toBe("1");
    expect(flags["data-out"]).toBe("jayson-tatum");
    expect(flags["data-miss"]).toBe("0");
    const absent = cellFlags({ isHome: false, opponentAbbr: "NYK", restDays: 0, min: 0, fga: 0, usg: null, teammatesOut: [], oppRanks: { dvp: null } }, true);
    expect(absent["data-miss"]).toBe("1");
    expect(absent["data-min30"]).toBe("0");
    expect(absent["data-home"]).toBe("0");
  });
});
