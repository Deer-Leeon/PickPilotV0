import { describe, expect, it } from "vitest";
import { buildTrendScale, studioTrend, trendFraction } from "./chart";
import { gradeTone } from "./grades";
import { computeHitRate, isHit } from "./hitRate";
import { isSoftMatchup } from "./matchup";
import { formatOdds, formatSpread, formatWinPercent, impliedProbability, noVig, probabilityToAmerican, winPercents } from "./odds";
import { SAMPLE_WINDOWS, average, sampleOptions, takeSample } from "./sample";
import { defenseReading, ownPointsReading, summarizeComps } from "./similar";
import { availableStats, formatPropLine, formatPropTitle, getStatValue, isDoubleDouble, isStatId, statNoun } from "./stats";
import type { OppRanks, PlayerProp, StatId } from "@/data/types";

describe("stats", () => {
  const game = { pts: 31, reb: 12, ast: 6, threes: 4 };

  it("derives every stat family from one box score row", () => {
    expect(getStatValue(game, "PTS")).toBe(31);
    expect(getStatValue(game, "REB")).toBe(12);
    expect(getStatValue(game, "AST")).toBe(6);
    expect(getStatValue(game, "3PM")).toBe(4);
    expect(getStatValue(game, "PA")).toBe(37);
    expect(getStatValue(game, "PR")).toBe(43);
    expect(getStatValue(game, "RA")).toBe(18);
    expect(getStatValue(game, "PRA")).toBe(49);
  });

  it("counts a double-double only when two categories reach ten", () => {
    const full = { stl: 1, blk: 0 };
    expect(isDoubleDouble({ ...game, ...full })).toBe(true);
    expect(getStatValue({ ...game, ...full }, "DD")).toBe(1);
    expect(isDoubleDouble({ pts: 37, reb: 4, ast: 9, threes: 8, ...full })).toBe(false);
    expect(getStatValue({ pts: 9, reb: 14, ast: 2, threes: 0, ...full }, "DD")).toBe(0);
  });

  it("formats prop labels", () => {
    expect(formatPropLine(14.5, "RA")).toBe("14.5 R+A");
    expect(formatPropTitle("Jayson Tatum", "Over", 28.5, "PTS")).toBe("Jayson Tatum Over 28.5 PTS");
    expect(isStatId("PRA")).toBe(true);
    expect(isStatId("XYZ")).toBe(false);
  });

  it("lists the posted stats in tab order", () => {
    const prop = (stat: StatId) => ({ stat }) as PlayerProp;
    expect(availableStats([prop("REB"), prop("PTS"), prop("PRA")])).toEqual(["PTS", "REB", "PRA"]);
    expect(availableStats([])).toEqual([]);
  });

  it("names a stat in words for a sentence", () => {
    expect(statNoun("PTS")).toBe("points");
    expect(statNoun("RA")).toBe("rebounds + assists");
    expect(statNoun("3PM")).toBe("made threes");
    expect(statNoun("DD")).toBe("double-doubles");
  });
});

describe("hit rate", () => {
  it("counts results over and under a line", () => {
    expect(computeHitRate([30, 20, 29], 28.5)).toMatchObject({ hits: 2, misses: 1, total: 3 });
    expect(computeHitRate([30, 20, 29], 28.5, "under")).toMatchObject({ hits: 1, misses: 2, total: 3 });
    expect(isHit(29, 28.5)).toBe(true);
    expect(isHit(29, 28.5, "under")).toBe(false);
  });

  it("leaves pushes out of the denominator", () => {
    const result = computeHitRate([10, 8, 12, 10], 10);
    expect(result).toMatchObject({ hits: 1, misses: 1, pushes: 2, total: 2, rate: 0.5 });
  });

  it("has no rate for an empty sample instead of 0%", () => {
    const empty = computeHitRate([], 10);
    expect(empty.rate).toBeNull();
  });
});

describe("odds", () => {
  it("formats American odds and spreads", () => {
    expect(formatOdds(-110)).toBe("-110");
    expect(formatOdds(164)).toBe("+164");
    expect(formatSpread(4.5)).toBe("+4.5");
    expect(formatSpread(-4.5)).toBe("-4.5");
    expect(formatSpread(0)).toBe("PK");
  });

  it("converts between price and probability", () => {
    expect(impliedProbability(-110)).toBeCloseTo(0.5238, 4);
    expect(impliedProbability(100)).toBeCloseTo(0.5, 4);
    expect(impliedProbability(150)).toBeCloseTo(0.4, 4);
    expect(probabilityToAmerican(0.6)).toBe(-150);
    expect(probabilityToAmerican(0.4)).toBe(150);
    expect(probabilityToAmerican(impliedProbability(-192))).toBe(-192);
  });

  it("reads a pick'em with the vig taken out as an even price", () => {
    expect(noVig(-110, -110)).toEqual({ awayShare: 0.5, homeShare: 0.5, awayPrice: -100, homePrice: -100 });
  });

  it("shortens the favorite once the vig is out, and leaves a missing side unread", () => {
    const reading = noVig(-150, 130);
    expect(reading).not.toBeNull();
    expect(reading!.awayShare + reading!.homeShare).toBeCloseTo(1);
    expect(reading!.awayShare).toBeGreaterThan(0.5);
    expect(Math.abs(reading!.awayPrice)).toBeLessThan(150);
    expect(reading!.homePrice).toBeGreaterThan(0);
    expect(noVig(null, -110)).toBeNull();
    expect(noVig(-110, 0)).toBeNull();
  });

  it("gives each side's win chance to a tenth, adding to exactly 100.0", () => {
    expect(winPercents(noVig(-110, -110)!)).toEqual({ away: 50, home: 50 });
    expect(winPercents(noVig(-180, 150)!)).toEqual({ away: 61.6, home: 38.4 });
    for (const [away, home] of [[-180, 150], [-1000, 650], [125, -145], [-105, -115]] as const) {
      const percents = winPercents(noVig(away, home)!);
      expect(Math.round((percents.away + percents.home) * 10)).toBe(1000);
    }
  });

  it("writes a win chance with one decimal", () => {
    expect(formatWinPercent(33.1)).toBe("33.1%");
    expect(formatWinPercent(50)).toBe("50.0%");
  });
});

describe("sample windows", () => {
  const log = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  it("takes the most recent games and keeps their order", () => {
    expect(takeSample(log, "l5")).toEqual([8, 9, 10, 11, 12]);
    expect(takeSample(log, "l10")).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(takeSample(log, "season")).toEqual(log);
    expect(takeSample([1, 2], "l5")).toEqual([1, 2]);
  });

  it("labels the windows the same on every page, in the order a page asks for", () => {
    expect(sampleOptions(["l3", "l5", "season"])).toEqual([
      { value: "l3", label: "L3" },
      { value: "l5", label: "L5" },
      { value: "season", label: "Season" },
    ]);
    expect(sampleOptions(SAMPLE_WINDOWS).map((option) => option.label)).toEqual(["L5", "L10", "Season"]);
  });

  it("averages to null when there is no data", () => {
    expect(average([])).toBeNull();
    expect(average([2, 4])).toBe(3);
  });
});

describe("matchup", () => {
  it("treats rank 20 and worse as a soft matchup", () => {
    expect(isSoftMatchup(19)).toBe(false);
    expect(isSoftMatchup(20)).toBe(true);
  });
});

describe("chart scales", () => {
  it("uses a fixed 1-30 scale for ranks with soft defenses favourable", () => {
    const scale = buildTrendScale("oppDef", [24, 5], 0, "PF");
    expect(scale.label).toBe("Opponent defense vs forwards");
    expect([scale.min, scale.max]).toEqual([1, 30]);
    expect(scale.isFavorable(24)).toBe(true);
    expect(scale.isFavorable(5)).toBe(false);
    expect(scale.format(24)).toBe("#24");
    expect(trendFraction(30, scale)).toBe(0.9);
    expect(trendFraction(1, scale)).toBe(0.1);
  });

  it("scales minutes to the sample and compares with the season average", () => {
    const scale = buildTrendScale("min", [29, 42], 36.3, "PF");
    expect(scale.min).toBeLessThanOrEqual(29);
    expect(scale.max).toBeGreaterThanOrEqual(42);
    expect(scale.isFavorable(37)).toBe(true);
    expect(scale.isFavorable(34)).toBe(false);
    expect(scale.format(37)).toBe("37m");
  });
});

describe("studio trend", () => {
  const ranks = (dvp: number): OppRanks => ({
    dvp,
    pnr: 15,
    defRtg: 15,
    pace: 15,
    iso: 15,
    transition: 15,
    ftRate: 15,
    rebAllowed: 15,
    zoneAtb3: 15,
    zoneRim: 15,
    paintPts: 15,
    pullUp: 15,
    catchShoot: 15,
    corner3: 15,
  });
  const game = (dvp: number, min: number, fga: number, usg: number) => ({ oppRanks: ranks(dvp), min, fga, usg });
  const upcoming = { oppRanks: ranks(1), projectedMin: 36.5, projectedFga: 21.5 };

  it("reads a stored defensive rank", () => {
    const model = studioTrend("oppDef", [game(11, 30, 18, 28), game(24, 34, 16, 22)], [game(11, 30, 18, 28), game(24, 34, 16, 22)], upcoming, "SF");
    expect(model?.points.map((point) => point.text)).toEqual(["#11", "#24"]);
    expect(model?.points[0]?.favorable).toBe(false);
    expect(model?.points[1]?.favorable).toBe(true);
    expect(model?.tonight?.caption).toBe("#1 Tough");
    expect(studioTrend("oppDef", [game(11, 30, 18, 28)], [game(11, 30, 18, 28)], { ...upcoming, oppRanks: ranks(30) }, "SF")?.tonight?.caption).toBe("#30 Soft");
  });

  it("reads a stored usage and leaves tonight off", () => {
    const model = studioTrend("usg", [game(15, 30, 10, 28)], [game(15, 30, 10, 28)], upcoming, "PF");
    expect(model?.points[0]).toMatchObject({ text: "28%", favorable: true, fraction: 0.5 });
    expect(model?.tonight).toBeNull();
  });

  it("places tonight's minutes from the projected total", () => {
    const games = [game(15, 30, 18, 20), game(15, 34, 16, 22)];
    const model = studioTrend("min", games, games, upcoming, "SF");
    expect(model?.tonight?.text).toBe("36.5m");
    expect(model?.tonight?.caption).toBe("36.5m");
  });
});

describe("similar players", () => {
  it("summarises how comps did against their lines", () => {
    const comp = (line: number, actual: number) => ({ playerId: "p", date: "2026-11-08", playerName: "P", teamAbbr: "ORL", headshotKey: null, line, actual });
    const summary = summarizeComps([comp(24.5, 31), comp(21.5, 26), comp(19.5, 23), comp(20.5, 18), comp(20.5, 25)]);
    expect(summary.hitRate).toMatchObject({ hits: 4, total: 5 });
    expect(summary.averageDiff).toBeCloseTo(3.3, 5);
    expect(summary.rows[3].hit).toBe(false);
  });

  it("has no averages without comps", () => {
    const summary = summarizeComps([]);
    expect(summary.averageDiff).toBeNull();
    expect(summary.hitRate.rate).toBeNull();
  });

  it("reads the forwards who faced the Knicks, and leaves a sixth game off", () => {
    const comp = (playerName: string, line: number, actual: number, date: string) => ({
      playerId: playerName.toLowerCase().replaceAll(" ", "-"),
      date,
      playerName,
      teamAbbr: "ORL",
      headshotKey: null,
      line,
      actual,
    });
    const reading = defenseReading(
      [
        comp("Paolo Banchero", 24.5, 31, "2026-11-08"),
        comp("Franz Wagner", 21.5, 26, "2026-11-04"),
        comp("Jalen Johnson", 19.5, 23, "2026-11-01"),
        comp("Brandon Miller", 20.5, 18, "2026-10-29"),
        comp("Pascal Siakam", 20.5, 25, "2026-10-25"),
        comp("Left Off", 20.5, 10, "2026-10-20"),
      ],
      "forwards",
      "NYK",
    );
    expect(reading).toMatchObject({ group: "forwards", hits: 4, total: 5, opponent: "NYK" });
    expect(reading?.rows.map((row) => row.name)).toEqual(["Paolo Banchero", "Franz Wagner", "Jalen Johnson", "Brandon Miller", "Pascal Siakam"]);
    expect(reading?.rows[0]?.playerId).toBe("paolo-banchero");
    expect(reading?.rows[3]).toMatchObject({ name: "Brandon Miller", result: "under" });
  });

  it("calls a tie a push and leaves it out of the count", () => {
    const comp = (playerName: string, actual: number) => ({ playerId: playerName, date: "2026-11-08", playerName, teamAbbr: "ORL", headshotKey: null, line: 20, actual });
    const reading = defenseReading([comp("A", 25), comp("B", 21), comp("C", 22), comp("D", 20)], "guards", "PHI");
    expect(reading).toMatchObject({ hits: 3, total: 3 });
    expect(reading?.rows[3]?.result).toBe("push");
  });

  it("says nothing when fewer than three games were decided", () => {
    const comp = (playerName: string, actual: number) => ({ playerId: playerName, date: "2026-11-08", playerName, teamAbbr: "ORL", headshotKey: null, line: 20, actual });
    expect(defenseReading([comp("A", 25), comp("B", 15), comp("C", 20)], "forwards", "BOS")).toBeNull();
    expect(defenseReading([], "forwards", "BOS")).toBeNull();
  });

  it("counts the five games it lists, and leaves an older game out", () => {
    const game = (day: number, pts: number) => ({ date: `2026-10-${String(day).padStart(2, "0")}`, opponentAbbr: "BOS", opponentLogoKey: "bos", isHome: day % 2 === 0, pts });
    const games = [30, 21, 24, 15, 28, 11].map((pts, index) => game(index + 1, pts));
    const reading = ownPointsReading(games, 20, "Mitchell");
    expect(reading).toMatchObject({ name: "Mitchell", hits: 3, total: 5 });
    expect(reading?.rows.map((row) => row.date)).toEqual(["2026-10-06", "2026-10-05", "2026-10-04", "2026-10-03", "2026-10-02"]);
    expect(reading?.rows[0]).toMatchObject({ opponent: "BOS", isHome: true, line: 20, result: "under" });
    expect(reading?.rows[1]?.result).toBe("over");
    expect(reading?.rows[4]?.result).toBe("over");
  });

  it("leaves a tie out of his points count and still lists it", () => {
    const game = (day: number, pts: number) => ({ date: `2026-11-0${day}`, opponentAbbr: "PHI", opponentLogoKey: null, isHome: true, pts });
    const reading = ownPointsReading([game(1, 25), game(2, 20), game(3, 18), game(4, 22)], 20, "Mitchell");
    expect(reading).toMatchObject({ hits: 2, total: 3 });
    expect(reading?.rows.map((row) => row.result)).toEqual(["over", "under", "push", "over"]);
  });

  it("says nothing about his points when fewer than three games were decided", () => {
    const game = (pts: number) => ({ date: "2026-11-01", opponentAbbr: "PHI", opponentLogoKey: null, isHome: true, pts });
    expect(ownPointsReading([game(25), game(20)], 20, "Mitchell")).toBeNull();
    expect(ownPointsReading([], 20, "Mitchell")).toBeNull();
  });
});

describe("grades", () => {
  it("only decides the colour", () => {
    expect(gradeTone("A-")).toBe("good");
    expect(gradeTone("B+")).toBe("good");
    expect(gradeTone("C")).toBe("neutral");
    expect(gradeTone("D+")).toBe("bad");
    expect(gradeTone("F")).toBe("bad");
  });
});
