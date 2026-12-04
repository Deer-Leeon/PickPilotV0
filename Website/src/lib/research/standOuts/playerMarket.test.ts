import { beforeAll, describe, expect, it } from "vitest";
import { getPlayerResearch } from "@/data/repository";
import type { PlayerGameLogEntry, PlayerResearch } from "@/data/types";
import { isSoftMatchup, isToughMatchup } from "../matchup";
import { FIGURE_MAX_LENGTH, STAND_OUT_LIMIT } from "./standOut";
import { standOutTargets } from "./targets";
import { MIN_SPLIT_SHARE } from "./splits";
import { BROADCAST_PLAYER_SHOWS, STUDIO_PLAYER_SHOWS, playerMarketStandOuts, type PlayerMarketStandOutInput } from "./playerMarket";

const studioPlayerStandOuts = (input: PlayerMarketStandOutInput) => playerMarketStandOuts(input, STUDIO_PLAYER_SHOWS);

let tatum: PlayerResearch;
let brunson: PlayerResearch;

beforeAll(async () => {
  tatum = (await getPlayerResearch("nba", "jayson-tatum"))!;
  brunson = (await getPlayerResearch("nba", "jalen-brunson"))!;
});

const find = (found: ReturnType<typeof studioPlayerStandOuts>, id: string) => found.find((item) => item.id === id);

/** A copy of the log where each game scores what the test says. */
function withPoints(log: readonly PlayerGameLogEntry[], points: (index: number) => number): PlayerGameLogEntry[] {
  return log.map((game, index) => ({ ...game, pts: points(index) }));
}

/** Tatum with one PTS prop at the given line, and nothing else posted. */
function withLine(research: PlayerResearch, line: number): PlayerResearch {
  const prop = research.props.find((entry) => entry.stat === "PTS")!;
  return { ...research, props: [{ ...prop, line, grade: "B" }] };
}

describe("playerMarketStandOuts", () => {
  it("states the hit rate with its market and sample, as the chart headline counts it", () => {
    expect(find(studioPlayerStandOuts({ research: tatum, stat: "PTS", window: "season" }), "hit-rate")).toMatchObject({
      tone: "good",
      subject: "Prop hit rate",
      figure: "67%",
      text: "Over 28.5 PTS · 8 of 12 this season",
      targets: [standOutTargets.hitRate, standOutTargets.chart],
    });
    expect(find(studioPlayerStandOuts({ research: tatum, stat: "AST", window: "l5" }), "hit-rate")).toMatchObject({ figure: "80%", text: "Over 5.5 AST · 4 of 5 last 5" });
  });

  it("leaves a push out of the count and keeps the window's real length", () => {
    const pushes = { ...withLine(tatum, 20), gameLog: withPoints(tatum.gameLog, (index) => (index === tatum.gameLog.length - 1 ? 20 : 30)) };
    expect(find(studioPlayerStandOuts({ research: pushes, stat: "PTS", window: "l10" }), "hit-rate")).toMatchObject({ figure: "100%", text: "Over 20 PTS · 9 of 9 last 10" });
  });

  it("says nothing on a small sample, and nothing for a market he has not posted", () => {
    const short = { ...tatum, gameLog: tatum.gameLog.slice(-4) };
    expect(find(studioPlayerStandOuts({ research: short, stat: "PTS", window: "season" }), "hit-rate")).toBeUndefined();
    expect(studioPlayerStandOuts({ research: { ...tatum, props: [] }, stat: "PTS", window: "season" })).toEqual([]);
  });

  it("names the market and sample behind a grade", () => {
    const graded = { ...tatum, props: tatum.props.map((prop) => (prop.stat === "PTS" ? { ...prop, grade: "A" as const } : prop)) };
    expect(find(studioPlayerStandOuts({ research: graded, stat: "PTS", window: "l10" }), "grade")).toMatchObject({
      tone: "good",
      figure: "A",
      text: expect.stringMatching(/^Over 28\.5 PTS · \d+ of \d+ last 10$/),
      targets: [standOutTargets.prop, standOutTargets.chart],
    });
  });

  it("points tonight's defense against his position at the header chip", () => {
    const soft = { ...tatum, upcoming: { ...tatum.upcoming, oppRanks: { ...tatum.upcoming.oppRanks, dvp: 27 } } };
    expect(find(studioPlayerStandOuts({ research: soft, stat: "PTS", window: "l10" }), "defense")).toMatchObject({
      tone: "good",
      figure: "#27",
      subject: `${tatum.opponent.abbr} vs ${tatum.player.matchupPosition}`,
      targets: [standOutTargets.defense, standOutTargets.hero],
    });
    const middle = { ...tatum, upcoming: { ...tatum.upcoming, oppRanks: { ...tatum.upcoming.oppRanks, dvp: 15 } } };
    expect(find(studioPlayerStandOuts({ research: middle, stat: "PTS", window: "l10" }), "defense")).toBeUndefined();
  });

  it("calls out only the big, clearly soft or tough splits, and only for markets they make", () => {
    const found = studioPlayerStandOuts({ research: brunson, stat: "PTS", window: "season" }).filter((item) => item.id.startsWith("split:"));
    const rows = [
      ...brunson.shotProfile.zones.season.map((split) => ({ id: `split:zone:${split.zone}`, share: split.share, rank: split.oppRank })),
      ...brunson.shotProfile.shotTypes.season.map((split) => ({ id: `split:shot:${split.type}`, share: split.share, rank: split.oppRank })),
      ...brunson.shotProfile.playTypes.season.map((split) => ({ id: `split:play:${split.type}`, share: split.share, rank: split.oppRank })),
    ];
    // Guards the test itself: Boston has to be clearly soft or tough somewhere Brunson shoots a lot.
    expect(found.length).toBeGreaterThan(0);
    for (const item of found) {
      const row = rows.find((entry) => entry.id === item.id)!;
      expect(row.share).toBeGreaterThanOrEqual(MIN_SPLIT_SHARE);
      expect(item.tone === "good" ? isSoftMatchup(row.rank) : isToughMatchup(row.rank)).toBe(true);
      expect(item.text).toMatch(new RegExp(`^${row.share}% of his (shots|plays) this season · ${brunson.opponent.abbr} ranks \\d+(st|nd|rd|th) here$`));
      expect(item.targets).toEqual([item.id]);
    }
    expect(studioPlayerStandOuts({ research: brunson, stat: "AST", window: "season" }).some((item) => item.id.startsWith("split:"))).toBe(false);
  });

  it("compares the games a ruled-out teammate missed, pointing at the header", () => {
    const out = tatum.teammateOut!;
    const gameLog = withPoints(tatum.gameLog, (index) => (index < 4 ? 36 : 24)).map((game, index) => ({ ...game, teammatesOut: index < 4 ? [out.id] : [] }));
    expect(find(studioPlayerStandOuts({ research: { ...tatum, gameLog }, stat: "PTS", window: "l10" }), "teammate-out")).toMatchObject({
      tone: "good",
      figure: "+12.0",
      text: `36.0 PTS in 4 games without him · 24.0 in ${gameLog.length - 4} with`,
      targets: [standOutTargets.teammate, standOutTargets.hero],
    });
  });

  it("states how similar players fared as a rate with its line and sample", () => {
    const comp = tatum.similar[0]!;
    const similar = [true, true, true, false].map((hit) => ({ ...comp, line: 20, actual: hit ? 25 : 15 }));
    expect(find(studioPlayerStandOuts({ research: { ...tatum, similar }, stat: "PTS", window: "l10" }), "similar")).toMatchObject({
      figure: "75%",
      text: `Over their points line in 3 of 4 games vs ${tatum.opponent.abbr}`,
      targets: [standOutTargets.similar],
    });
  });

  it("flags the second night of a back-to-back at the header chip", () => {
    expect(find(studioPlayerStandOuts({ research: { ...tatum, upcoming: { ...tatum.upcoming, restDays: 0 } }, stat: "PTS", window: "l10" }), "rest")).toMatchObject({
      targets: [standOutTargets.rest, standOutTargets.hero],
    });
  });

  it("stays within the cap and never links away from the page", () => {
    for (const research of [tatum, brunson]) {
      for (const { stat } of research.props) {
        for (const window of ["l5", "l10", "season"] as const) {
          const found = studioPlayerStandOuts({ research, stat, window });
          expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
          expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
          expect(found.every((item) => item.href === null)).toBe(true);
          expect(found.every((item) => item.figure === null || item.figure.length <= FIGURE_MAX_LENGTH)).toBe(true);
          // No finding points at the Classic filter drawer, which Studio does not have.
          expect(found.flatMap((item) => item.targets).some((key) => key.startsWith("filter"))).toBe(false);
        }
      }
    }
  });

  it("on Broadcast, calls out only the zones it draws and nothing about similar players", () => {
    const similar = Array.from({ length: 10 }, (_, index) => ({ ...tatum.similar[0]!, line: 20, actual: index < 9 ? 25 : 15 }));
    for (const research of [brunson, { ...tatum, similar }]) {
      for (const { stat } of research.props) {
        const found = playerMarketStandOuts({ research, stat, window: "season" }, BROADCAST_PLAYER_SHOWS);
        expect(found.some((item) => item.id === "similar" || item.id.startsWith("split:shot") || item.id.startsWith("split:play"))).toBe(false);
      }
    }
    // The zones Studio calls out, Broadcast does too.
    const zones = (found: { id: string }[]) => found.filter((item) => item.id.startsWith("split:zone")).map((item) => item.id);
    expect(zones(playerMarketStandOuts({ research: brunson, stat: "PTS", window: "season" }, BROADCAST_PLAYER_SHOWS))).toEqual(
      expect.arrayContaining(zones(studioPlayerStandOuts({ research: brunson, stat: "PTS", window: "season" }))),
    );
  });
});
