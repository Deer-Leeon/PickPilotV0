import { describe, expect, it } from "vitest";
import { packFilterRanks } from "./oppFilterRanks";
import {
  teammateSwing,
  activeChipLabel,
  applyLogFilters,
  availableChips,
  cellFlags,
  chartAddress,
  chartWindow,
  openingChoice,
  openingWindow,
  windowParam,
  choiceForWindow,
  effectiveChoice,
  exactWindow,
  filteredRate,
  litWindow,
  parseLogFilters,
  previewChoice,
  CHALLENGING_RANGE,
  FAVORABLE_RANGE,
  rangeScale,
  rangeStep,
  serializeLogFilters,
  sliderEnds,
  snapBound,
  setChipRange,
  suggestedChips,
  toggleChip,
  toggleSeason,
  type LogGame,
  type MissedNight,
} from "./logFilters";
import { matchChips, matchTeammates } from "./filterSearch";

type Played = LogGame & { pts: number; reb: number; ast: number; threes: number; fgm: number };

function played(partial: Partial<Played> & Pick<Played, "id" | "date" | "opponentAbbr">): Played {
  return {
    isHome: false,
    restDays: 2,
    min: 32,
    fga: 12,
    fgm: 6,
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
  const older = [played({ id: "o", date: "2024-12-01", opponentAbbr: "BOS", isHome: true, pts: 12 })];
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
    const drawn = applyLogFilters(current, prior, missed, { scope: [2026], count: 10, chips: ["home"] });
    expect(drawn.games.map((game) => game.id)).toEqual(["a", "c", "e"]);
    expect(drawn.missed.map((game) => game.id)).toEqual(["m-home"]);
  });

  it("drops missed nights when the chip needs minutes", () => {
    const drawn = applyLogFilters(current, prior, missed, { scope: [2026], count: "all", chips: ["min:30~"] });
    expect(drawn.games.map((game) => game.id)).toEqual(["a", "c", "d", "f"]);
    expect(drawn.missed).toEqual([]);
  });

  it("reads 25/26 on its own, and joins the seasons that are on", () => {
    expect(applyLogFilters(current, prior, missed, choiceForWindow("prior", "BOS")).games.map((game) => game.id)).toEqual(["p"]);
    const both = applyLogFilters(current, prior, missed, { scope: [2025, 2026], count: "all", chips: ["opp:BOS"] });
    expect(both.games.map((game) => game.id)).toEqual(["p", "a", "d"]);
    const mixed = applyLogFilters(current, prior, missed, { scope: [2024, 2026], count: "all", chips: ["opp:BOS"] }, older);
    expect(mixed.games.map((game) => game.id)).toEqual(["o", "a", "d"]);
    expect(mixed.missed).toEqual([]);
  });

  it("leaves the rate off below five decided games and when nothing matches", () => {
    expect(filteredRate(applyLogFilters(current, prior, missed, { scope: [2026], count: 10, chips: ["home"] }).games, "PTS", 15)).toBeNull();
    const none = applyLogFilters(current, prior, missed, { scope: [2026], count: 10, chips: ["opp:SAS"] });
    expect(none.games).toEqual([]);
    expect(none.empty).toBe("No matching games.");
    expect(filteredRate(none.games, "PTS", 15)).toBeNull();
  });

  it("prints a rate once five games are decided", () => {
    const games = applyLogFilters(current, prior, missed, { scope: [2026], count: "all", chips: [] }).games;
    expect(filteredRate(games, "PTS", 15)).toBeCloseTo(4 / 6);
  });

  it("offers a chip only when a game matches, and suggests the F3 list", () => {
    const chips = availableChips(current, "BOS");
    expect(chips.some((chip) => chip.id === "min")).toBe(true);
    expect(chips.some((chip) => chip.id === "opp:BOS")).toBe(true);
    expect(chips.some((chip) => chip.id === "opp:SAS")).toBe(false);
    expect(chips.some((chip) => chip.id === "usg")).toBe(true);
    expect(suggestedChips(chips, "BOS").map((chip) => chip.id)).toEqual(["min", "opp:BOS", "usg", "fga"]);
    expect(matchChips(chips, "b2b").map((chip) => chip.id)).toEqual(["b2b"]);
    expect(matchChips(chips, "h2h").map((chip) => chip.id)).toEqual(["opp:BOS"]);
  });

  it("finds a chip by a partial name or a common alias, and a teammate by name", () => {
    const ranked = current.map((game, index) => ({
      ...game,
      oppRanks: { dvp: 5 + index },
      ranks: packFilterRanks({ defRtg: 3, pace: 10, pullUp: 4, fg3a: 5, fta: 6, atb3: 7, mid: 8, paint: 9, ra: 2 }),
    }));
    const chips = availableChips(ranked, "BOS");
    expect(matchChips(chips, "usage").map((chip) => chip.id)).toEqual(["usg"]);
    expect(matchChips(chips, "dvp").map((chip) => chip.id)).toEqual(["dvp"]);
    expect(matchChips(chips, "back to back").map((chip) => chip.id)).toEqual(["b2b"]);
    expect(matchChips(chips, "back-to-back").map((chip) => chip.id)).toEqual(["b2b"]);
    expect(matchChips(chips, "restri").map((chip) => chip.id)).toEqual(["ra"]);
    expect(matchChips(chips, "minute").map((chip) => chip.id)).toEqual(["min"]);
    expect(matchChips(chips, "pick and roll")).toEqual([]);
    expect(matchChips(chips, "zzzz")).toEqual([]);
    const mates = [
      { id: "derrick-white", name: "Derrick White" },
      { id: "amari-williams", name: "Amari Williams" },
    ];
    expect(matchTeammates(mates, "white").map((person) => person.id)).toEqual(["derrick-white"]);
    expect(matchTeammates(mates, "Derrick").map((person) => person.id)).toEqual(["derrick-white"]);
    expect(matchTeammates(mates, "williams").map((person) => person.id)).toEqual(["amari-williams"]);
    expect(matchTeammates(mates, "zzzz")).toEqual([]);
  });

  it("round-trips a custom choice and treats the plain last ten as the window", () => {
    const custom = { scope: [2025, 2026] as const, count: 20 as const, chips: ["home", "opp:BOS"] };
    expect(parseLogFilters(serializeLogFilters(custom))).toEqual({ ...custom, rankWindow: "all" });
    expect(parseLogFilters("prior")).toEqual({ scope: [2025], count: 10, chips: [], rankWindow: "all" });
    expect(parseLogFilters("both,n:all")).toEqual({ scope: [2025, 2026], count: 20, chips: [], rankWindow: "all" });
    expect(parseLogFilters("n:all")).toEqual({ scope: [2026], count: 20, chips: [], rankWindow: "all" });
    expect(parseLogFilters("s:2024,2026")).toEqual({ scope: [2024, 2026], count: 10, chips: [], rankWindow: "all" });
    expect(parseLogFilters("s:2024,2025,2026,n:all")).toEqual({ scope: [2024, 2025, 2026], count: 20, chips: [], rankWindow: "all" });
    expect(parseLogFilters("nope,n:0,opp:x")).toEqual({ scope: [2026], count: 10, chips: [], rankWindow: "all" });
    expect(serializeLogFilters({ scope: [2026], count: "all", chips: [] })).toBeNull();
    expect(serializeLogFilters({ scope: [2026], count: 20, chips: [] })).toBe("n:20");
    expect(exactWindow(choiceForWindow("season", "BOS"), "BOS")).toBe("season");
    expect(exactWindow({ scope: [2026], count: 10, chips: ["home"] }, "BOS")).toBeNull();
    expect(litWindow({ scope: [2026], count: 10, chips: ["home"] }, "BOS")).toBe("l10");
    expect(litWindow({ scope: [2026], count: 20, chips: [] }, "BOS")).toBeNull();
    expect(choiceForWindow("season", "BOS").count).toBe("all");
    expect(choiceForWindow("prior", "BOS").count).toBe("all");
    expect(choiceForWindow("h2h", "BOS").count).toBe("all");
    expect(effectiveChoice("l10", null, "BOS")).toEqual(choiceForWindow("l10", "BOS"));
    expect(effectiveChoice("l10", "home", "BOS").chips).toEqual(["home"]);
    expect(effectiveChoice("l10", "n:all", "BOS").count).toBe(20);
    expect(effectiveChoice("season", "home", "BOS")).toEqual({ scope: [2026], count: "all", chips: ["home"], rankWindow: "all" });
    expect(effectiveChoice("season", "s:2024,2026", "BOS")).toEqual({ scope: [2024, 2026], count: "all", chips: [], rankWindow: "all" });
    expect(effectiveChoice("prior", "home", "BOS")).toEqual({ scope: [2025], count: "all", chips: ["home"], rankWindow: "all" });
    expect(effectiveChoice("h2h", "home", "BOS")).toEqual({ scope: [2024, 2025, 2026], count: "all", chips: ["home", "opp:BOS"], rankWindow: "all" });
    expect(effectiveChoice("season", "n:all,home", "BOS")).toEqual({ scope: [2026], count: 20, chips: ["home"], rankWindow: "all" });
    expect(chartAddress({ scope: [2026], count: "all", chips: ["home"] }, "BOS", "l10")).toEqual({ window: "season", filters: "home" });
    expect(chartAddress({ scope: [2024, 2026], count: "all", chips: [] }, "BOS", "l10")).toEqual({ window: "season", filters: "s:2024,2026" });
    expect(chartAddress(choiceForWindow("season", "BOS"), "BOS", "l10")).toEqual({ window: "season", filters: null });
    expect(chartAddress({ scope: [2025], count: "all", chips: ["home"] }, "BOS", "l10")).toEqual({ window: "prior", filters: "s:2025,home" });
    expect(effectiveChoice("prior", "s:2025,home", "BOS")).toEqual({ scope: [2025], count: "all", chips: ["home"], rankWindow: "all" });
    expect(chartAddress({ scope: [2024, 2025, 2026], count: "all", chips: ["home", "opp:BOS"] }, "BOS", "l10")).toEqual({
      window: "h2h",
      filters: "s:2024,2025,2026,home,opp:BOS",
    });
    expect(chartAddress({ scope: [2026], count: 20, chips: [] }, "BOS", "l10")).toEqual({ window: null, filters: "n:20" });
  });

  it("keeps one chip from a family and carries the others onto another window", () => {
    const home = toggleChip({ scope: [2026], count: 10, chips: ["away"] }, "home");
    expect(home.chips).toEqual(["home"]);
    expect(toggleChip(home, "home").chips).toEqual([]);
    const preview = previewChoice("h2h", home, "NYK");
    expect(preview).toMatchObject({ scope: [2024, 2025, 2026], count: "all" });
    expect(preview.chips).toEqual(["home", "opp:NYK"]);
    const headToHead = choiceForWindow("h2h", "BKN");
    expect(previewChoice("l10", headToHead, "BKN")).toEqual({ scope: [2024, 2025, 2026], count: 10, chips: [], rankWindow: "all" });
    expect(previewChoice("season", headToHead, "BKN")).toEqual({ scope: [2024, 2025, 2026], count: "all", chips: [], rankWindow: "all" });
    expect(previewChoice("prior", { scope: [2026], count: 10, chips: ["home", "opp:BKN"] }, "BKN")).toEqual({
      scope: [2025],
      count: "all",
      chips: ["home"],
      rankWindow: "all",
    });
    expect(previewChoice("season", { scope: [2026], count: 10, chips: ["opp:NYK"] }, "BKN").chips).toEqual(["opp:NYK"]);
    expect(toggleSeason([2026], 2026)).toEqual([2026]);
    expect(toggleSeason([2026], 2024)).toEqual([2024, 2026]);
    expect(toggleChip({ scope: [2026], count: 10, chips: ["blowout"] }, "noblowout").chips).toEqual(["noblowout"]);
    expect(toggleChip({ scope: [2026], count: 10, chips: ["regular"] }, "playoffs").chips).toEqual(["playoffs"]);
  });

  it("keeps a game only when every chosen teammate sat, and drops a night he missed", () => {
    const games = [
      played({ id: "with", date: "2026-11-01", opponentAbbr: "BOS", pts: 20 }),
      played({ id: "also", date: "2026-11-02", opponentAbbr: "BOS", pts: 10 }),
      played({ id: "white", date: "2026-11-03", opponentAbbr: "NYK", teammatesOut: ["derrick-white"], pts: 30 }),
      played({ id: "both", date: "2026-11-05", opponentAbbr: "MIA", teammatesOut: ["derrick-white", "jrue-holiday"], pts: 8 }),
      played({ id: "again", date: "2026-11-08", opponentAbbr: "CHI", teammatesOut: ["derrick-white"], pts: 28 }),
    ];
    const one = applyLogFilters(games, [], missed, { scope: [2026], count: "all", chips: ["out:derrick-white"] });
    expect(one.games.map((game) => game.id)).toEqual(["white", "both", "again"]);
    expect(one.missed).toEqual([]);
    const pair = toggleChip({ scope: [2026], count: "all", chips: ["out:derrick-white"] }, "out:jrue-holiday");
    expect(pair.chips).toEqual(["out:derrick-white", "out:jrue-holiday"]);
    expect(applyLogFilters(games, [], missed, pair).games.map((game) => game.id)).toEqual(["both"]);
    expect(teammateSwing(games, "PTS", "derrick-white")).toBe(22 - 15);
    expect(teammateSwing(games, "PTS", "jrue-holiday")).toBeNull();
    expect(parseLogFilters(serializeLogFilters(pair))?.chips).toEqual(["out:derrick-white", "out:jrue-holiday"]);
  });

  it("keeps With and Without, combines teammates, and still reads an old out: link", () => {
    const games = [
      played({ id: "with", date: "2026-11-01", opponentAbbr: "BOS", pts: 20, teammatesWith: ["derrick-white", "jrue-holiday"] }),
      played({ id: "with-again", date: "2026-11-02", opponentAbbr: "BOS", pts: 20, teammatesWith: ["derrick-white", "jrue-holiday"] }),
      played({ id: "white-out", date: "2026-11-03", opponentAbbr: "NYK", pts: 30, teammatesOut: ["derrick-white"], teammatesWith: ["jrue-holiday"] }),
      played({ id: "both-out", date: "2026-11-05", opponentAbbr: "MIA", pts: 8, teammatesOut: ["derrick-white", "jrue-holiday"], teammatesWith: [] }),
      played({ id: "white-again", date: "2026-11-08", opponentAbbr: "CHI", pts: 28, teammatesOut: ["derrick-white"], teammatesWith: ["jrue-holiday"] }),
      played({ id: "before", date: "2026-10-22", opponentAbbr: "ATL", pts: 18, teammatesOut: [], teammatesWith: [] }),
    ];
    expect(applyLogFilters(games, [], missed, { scope: [2026], count: "all", chips: ["with:derrick-white"] }).games.map((game) => game.id)).toEqual(["with", "with-again"]);
    expect(applyLogFilters(games, [], missed, { scope: [2026], count: "all", chips: ["out:derrick-white"] }).games.map((game) => game.id)).toEqual(["white-out", "both-out", "white-again"]);
    const mixed = toggleChip({ scope: [2026], count: "all", chips: ["with:jrue-holiday"] }, "out:derrick-white");
    expect(mixed.chips).toEqual(["with:jrue-holiday", "out:derrick-white"]);
    expect(applyLogFilters(games, [], missed, mixed).games.map((game) => game.id)).toEqual(["white-out", "white-again"]);
    const swapped = toggleChip(mixed, "with:derrick-white");
    expect(swapped.chips).toEqual(["with:jrue-holiday", "with:derrick-white"]);
    expect(toggleChip(swapped, "with:derrick-white").chips).toEqual(["with:jrue-holiday"]);
    expect(parseLogFilters("out:derrick-white").chips).toEqual(["out:derrick-white"]);
    expect(parseLogFilters("with:derrick-white,out:derrick-white").chips).toEqual(["out:derrick-white"]);
    expect(teammateSwing(games, "PTS", "derrick-white")).toBe(22 - 20);
    expect(teammateSwing(games, "PTS", "jrue-holiday")).toBeNull();
  });

  it("keeps a game in the chosen rank range and drops a night with no rank", () => {
    const games = [
      played({ id: "tough", date: "2026-11-01", opponentAbbr: "BOS", oppRanks: { dvp: 4 } }),
      played({ id: "mid", date: "2026-11-03", opponentAbbr: "NYK", oppRanks: { dvp: 16 } }),
      played({ id: "soft", date: "2026-11-05", opponentAbbr: "MIA", oppRanks: { dvp: 24 } }),
      played({ id: "open", date: "2026-11-08", opponentAbbr: "CHI", oppRanks: { dvp: null } }),
    ];
    const soft = applyLogFilters(games, [], missed, { scope: [2026], count: "all", chips: ["dvp:21~30"] });
    expect(soft.games.map((game) => game.id)).toEqual(["soft"]);
    expect(soft.missed).toEqual([]);
    const on = toggleChip({ scope: [2026], count: "all", chips: [] }, "dvp");
    expect(on.chips).toEqual(["dvp:~"]);
    expect(activeChipLabel(on.chips[0]!, availableChips(games))).toBe("Def vs Position");
    const narrowed = setChipRange(on, "dvp", 1, 10);
    expect(applyLogFilters(games, [], missed, narrowed).games.map((game) => game.id)).toEqual(["tough"]);
    expect(availableChips(games).filter((chip) => chip.group === "ranks").map((chip) => chip.id)).toEqual(["dvp"]);
  });

  it("maps old threshold links onto ranges", () => {
    expect(parseLogFilters("min30").chips).toEqual(["min:30~"]);
    expect(parseLogFilters("dvp10").chips).toEqual(["dvp:1~10"]);
    expect(parseLogFilters("fga15,usg25").chips).toEqual(["fga:15~", "usg:25~"]);
    expect(applyLogFilters(current, prior, missed, parseLogFilters("min30")).games.map((game) => game.id)).toEqual(["a", "c", "d", "f"]);
  });

  it("leaves out a game missing the value a range needs", () => {
    const games = [
      played({ id: "shot", date: "2026-11-01", opponentAbbr: "BOS", fga: 10, fgm: 5 }),
      played({ id: "none", date: "2026-11-03", opponentAbbr: "NYK", fga: 0, fgm: 0 }),
      played({ id: "drive", date: "2026-11-05", opponentAbbr: "MIA", fga: 0, fgm: 0, drives: 8 }),
      played({ id: "blank", date: "2026-11-08", opponentAbbr: "CHI", fga: 0, fgm: 0, drives: null }),
    ];
    expect(applyLogFilters(games, [], [], { scope: [2026], count: "all", chips: ["fg:40~60"] }).games.map((game) => game.id)).toEqual(["shot"]);
    expect(applyLogFilters(games, [], [], { scope: [2026], count: "all", chips: ["drives:1~20"] }).games.map((game) => game.id)).toEqual(["drive"]);
  });

  it("reads blowout, margin and the packed opponent ranks", () => {
    const games = [
      played({ id: "blow", date: "2026-11-01", opponentAbbr: "BOS", teamScore: 120, oppScore: 98, postseason: false, ranks: packFilterRanks({ defRtg: 3, pace: 10, pullUp: 4, fg3a: 5, fta: 6, atb3: 7, mid: 8, paint: 9, ra: 2 }) }),
      played({ id: "close", date: "2026-11-03", opponentAbbr: "NYK", teamScore: 110, oppScore: 108, postseason: true, ranks: packFilterRanks({ defRtg: 18, pace: 20, pullUp: 22, fg3a: 12, fta: 14, atb3: 16, mid: 18, paint: 20, ra: 24 }) }),
    ];
    expect(applyLogFilters(games, [], [], { scope: [2026], count: "all", chips: ["blowout"] }).games.map((game) => game.id)).toEqual(["blow"]);
    expect(applyLogFilters(games, [], [], { scope: [2026], count: "all", chips: ["playoffs"] }).games.map((game) => game.id)).toEqual(["close"]);
    expect(applyLogFilters(games, [], [], { scope: [2026], count: "all", chips: ["margin:10~30"] }).games.map((game) => game.id)).toEqual(["blow"]);
    expect(applyLogFilters(games, [], [], { scope: [2026], count: "all", chips: ["ra:1~10"] }).games.map((game) => game.id)).toEqual(["blow"]);
    expect(availableChips(games).some((chip) => chip.id === "ra")).toBe(true);
  });

  it("reads L10 ranks and keeps rw:l10 in the address", () => {
    const games = [
      played({
        id: "soft-all",
        date: "2026-11-01",
        opponentAbbr: "BOS",
        oppRanks: { dvp: 24 },
        rankWindows: { l5: { dvp: 4 }, l10: { dvp: 6 }, l15: { dvp: 8 } },
      }),
      played({
        id: "open-l10",
        date: "2026-11-03",
        opponentAbbr: "NYK",
        oppRanks: { dvp: 8 },
        rankWindows: { l5: { dvp: 22 }, l10: { dvp: null }, l15: { dvp: 12 } },
      }),
    ];
    expect(applyLogFilters(games, [], [], { scope: [2026], count: "all", chips: ["dvp:1~10"], rankWindow: "l10" }).games.map((game) => game.id)).toEqual(["soft-all"]);
    expect(parseLogFilters("dvp:1~10,rw:l10")).toEqual({ scope: [2026], count: 10, chips: ["dvp:1~10"], rankWindow: "l10" });
    expect(serializeLogFilters({ scope: [2026], count: 10, chips: ["dvp:1~10"], rankWindow: "l10" })).toBe("rw:l10,dvp:1~10");
    expect(rangeScale(games, "dvp")).toEqual({ lo: 1, hi: 30, step: 1 });
    expect(rangeScale(games, "min")?.step).toBe(1);
    expect(rangeStep("poss")).toBe(0.1);
    expect(sliderEnds({ id: "dvp", lo: 1, hi: 10 }, { lo: 1, hi: 30 })).toEqual([1, 10]);
    expect(sliderEnds({ id: "min", lo: 30, hi: null }, { lo: 18, hi: 36 })).toEqual([30, 36]);
    expect(snapBound(28.4, { lo: 18, hi: 36, step: 1 })).toBe(28);
    expect(snapBound(4.26, { lo: 3.1, hi: 6.8, step: 0.1 })).toBe(4.3);
    expect(snapBound(0, { lo: 1, hi: 30, step: 1 })).toBe(1);
    expect(CHALLENGING_RANGE).toEqual({ lo: 1, hi: 10 });
    expect(FAVORABLE_RANGE).toEqual({ lo: 21, hi: 30 });
    expect(applyLogFilters(games, [], [], setChipRange({ scope: [2026], count: "all", chips: ["dvp:1~30"], rankWindow: "l10" }, "dvp", CHALLENGING_RANGE.lo, CHALLENGING_RANGE.hi)).games.map((game) => game.id)).toEqual(["soft-all"]);
  });

  it("marks a column with the same answers the chips use", () => {
    const game = played({
      id: "a",
      date: "2026-11-01",
      opponentAbbr: "BKN",
      isHome: true,
      restDays: 0,
      teammatesOut: ["jayson-tatum"],
      teammatesWith: ["derrick-white"],
    });
    const flags = cellFlags(game, false);
    expect(flags["data-home"]).toBe("1");
    expect(flags["data-opp"]).toBe("BKN");
    expect(flags["data-rest"]).toBe("0");
    expect(flags["data-out"]).toBe("jayson-tatum");
    expect(flags["data-with"]).toBe("derrick-white");
    expect(flags["data-miss"]).toBe("0");
    const absent = cellFlags({ isHome: false, opponentAbbr: "NYK", restDays: 0, teammatesOut: [] }, true);
    expect(absent["data-miss"]).toBe("1");
    expect(absent["data-home"]).toBe("0");
    expect(absent["data-with"]).toBe("");
  });
});

describe("opening window", () => {
  it("opens on last season only when this season has no games and last season has some", () => {
    expect(openingWindow([], [1])).toBe("prior");
    expect(openingWindow([1], [1])).toBe("l10");
    expect(openingWindow([], [])).toBe("l10");
    expect(openingWindow([], [], [1])).toBe("l10");
    expect(openingChoice([], [], [1], "BOS")).toEqual({ scope: [2024], count: 10, chips: [], rankWindow: "all" });
  });

  it("lets the address win and leaves the opening window out of it", () => {
    expect(chartWindow("l10", [], [1])).toBe("l10");
    expect(chartWindow(null, [], [1])).toBe("prior");
    expect(windowParam("l10", "l10")).toBeNull();
    expect(windowParam("l10", "prior")).toBe("l10");
    expect(windowParam("prior", "prior")).toBeNull();
    expect(windowParam(null, "prior")).toBeNull();
  });
});
