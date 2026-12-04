import { beforeAll, describe, expect, it } from "vitest";
import { getGameLines, getSlatePlayers } from "@/data/repository";
import type { GameLineOffer, GameLines, InjuryReportEntry, SlateGamePlayers } from "@/data/types";
import { classicLinks, studioLinks } from "@/lib/routes";
import { FIGURE_MAX_LENGTH, STAND_OUT_LIMIT, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { broadcastSlateStandOuts, playerIndexStandOuts, slateStandOuts, type SlateBoardGame } from "./slate";
import { broadcastLinks } from "@/lib/routes";

const links = studioLinks("nba");
const LINKS = classicLinks("nba");
let slate: SlateGamePlayers[];
let night: SlateBoardGame[];
let nykBos: SlateBoardGame;

beforeAll(async () => {
  slate = await getSlatePlayers("nba");
  night = await Promise.all(slate.map(async ({ game, rosters }) => ({ game, rosters, lines: await getGameLines("nba", game.id) })));
  nykBos = night.find(({ game }) => game.id === "nyk-bos")!;
});

/** One game, with the records a test needs on its board lines and nobody injured. */
function withRecords(records: Partial<Record<string, [number, number]>>, injuries: InjuryReportEntry[] = []): SlateBoardGame {
  const lines = nykBos.lines!;
  const set = (offer: GameLineOffer): GameLineOffer => {
    const record = records[`${offer.market}:${offer.side}`] ?? [6, 6];
    return { ...offer, trend: { ...offer.trend, wins: record[0], losses: record[1] } };
  };
  const posted: GameLines = { ...lines, spread: lines.spread.map(set), total: lines.total.map(set), moneyline: lines.moneyline.map(set), derivatives: lines.derivatives.map(set) };
  const { away, home } = nykBos.rosters;
  return { ...nykBos, lines: posted, rosters: { ...nykBos.rosters, away: { ...away, injuries }, home: { ...home, injuries: [] } } };
}

describe("slateStandOuts", () => {
  it("names the game, the market and the sample of every line record, and points at the board's price", () => {
    const found = slateStandOuts([withRecords({ "spread:away": [8, 3], "moneyline:home": [3, 9] })], links);
    const spread = nykBos.lines!.spread[0];
    expect(found.find((item) => item.id === `${spread.id}:trend`)).toMatchObject({
      tone: "good",
      subject: spread.title,
      figure: "73%",
      text: "NYK @ BOS · covered in 8 of 11 games this season",
      href: links.game("nyk-bos", "odds"),
      targets: [standOutTargets.offer(spread.id), standOutTargets.team(nykBos.game.away.team.id)],
    });
    expect(found.find((item) => item.id === "nyk-bos:moneyline:home:trend")).toMatchObject({ tone: "bad", figure: "25%", text: "NYK @ BOS · won 3 of 12 games this season" });
  });

  it("keeps only the side of a total its record favours", () => {
    const found = slateStandOuts([withRecords({ "total:over": [9, 3], "total:under": [3, 9] })], links);
    expect(found.filter((item) => item.id.startsWith("nyk-bos:total"))).toEqual([
      expect.objectContaining({ id: "nyk-bos:total:over:trend", tone: "good", text: "NYK @ BOS · went over in 9 of 12 games this season" }),
    ]);
  });

  it("leaves out the lines the board does not show, an even record and a short one", () => {
    const found = slateStandOuts([withRecords({ "spread:away": [4, 0], "spread:home": [6, 6], "h1_spread:home": [10, 1], "h1_spread:away": [10, 1] })], links);
    expect(found).toEqual([]);
  });

  it("calls out the players ruled out, by game, and pointing at their chip", () => {
    const reported = slate.flatMap(({ rosters }) => [...rosters.away.injuries, ...rosters.home.injuries])[0]!;
    const entry: InjuryReportEntry = { ...reported, status: "OUT", impactNote: null };
    const questionable: InjuryReportEntry = { ...entry, id: "q", status: "QUESTIONABLE" };
    const found = slateStandOuts([withRecords({}, [entry, questionable])], links);
    expect(found).toEqual([
      expect.objectContaining({
        id: entry.id,
        tone: "bad",
        figure: "OUT",
        text: `NYK @ BOS · NYK · ${entry.injury}`,
        href: links.game("nyk-bos", "injuries"),
        targets: [standOutTargets.injury(entry.id), standOutTargets.team(entry.teamId)],
      }),
    ]);
  });

  it("says nothing about a game with no lines posted", () => {
    expect(slateStandOuts([{ ...withRecords({}), lines: null }], links)).toEqual([]);
  });

  it("keeps the whole night within the cap, with figures that fit", () => {
    const found = slateStandOuts(night, links);
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    expect(found.every((item) => item.figure === null || item.figure.length <= FIGURE_MAX_LENGTH)).toBe(true);
    expect(found.every((item) => / @ /.test(item.text))).toBe(true);
  });
});

describe("playerIndexStandOuts", () => {
  it("lists at most the limit of each tone, each prop once, and links every finding", () => {
    const found = playerIndexStandOuts(slate, LINKS);
    expect(found.filter((item) => item.tone === "good").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    expect(found.filter((item) => item.tone === "bad").length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    expect(found.filter((item) => item.tone === "good").length).toBeGreaterThan(0);
    expect(new Set(found.map((item) => item.id)).size).toBe(found.length);
    expect(found.every((item) => item.href?.startsWith("/nba/"))).toBe(true);
  });

  it("calls out a player ruled out, linked to that game's injury report", () => {
    const { game, rosters } = slate.find((entry) => entry.game.id === "nyk-bos")!;
    // Props are removed so the absences are not competing with them for a place in the list.
    const noProps = (roster: SlateGamePlayers["rosters"]["away"]) => ({ ...roster, starters: [], bench: [] });
    const found = playerIndexStandOuts([{ game, rosters: { ...rosters, away: noProps(rosters.away), home: noProps(rosters.home) } }], LINKS);
    const porzingis = found.find((item) => item.subject === "Kristaps Porzingis");
    expect(porzingis).toMatchObject({ tone: "bad", href: "/nba/games/nyk-bos/injuries" });
    expect(porzingis).toMatchObject({ figure: "OUT", targets: [expect.stringMatching(/^injury:/), "team:bos"] });
    expect(porzingis?.text).toMatch(/^BOS · /);
    // The feed's note on who gains from the absence is good news.
    expect(found.find((item) => item.subject === "Without Porzingis")).toMatchObject({ tone: "good" });
  });

  it("does not call out a player who is only questionable", () => {
    const found = playerIndexStandOuts(slate, LINKS);
    expect(found.some((item) => item.subject === "Marcus Smart")).toBe(false);
  });

  it("has nothing to say about a date with no games", () => {
    expect(playerIndexStandOuts([], LINKS)).toEqual([]);
  });

  it("finds the same things whichever design it links into", () => {
    const classic = playerIndexStandOuts(slate, LINKS);
    const studio = playerIndexStandOuts(slate, studioLinks("nba", "2026-11-14"));
    const unlinked = (items: readonly StandOut[]) => items.map((item) => ({ ...item, href: null }));
    expect(unlinked(studio)).toEqual(unlinked(classic));
    expect(studio.every((item) => item.href === null || item.href.startsWith("/nba/studio/"))).toBe(true);
    expect(studio.every((item) => item.href === null || item.href.includes("date=2026-11-14"))).toBe(true);
  });
});

describe("broadcastSlateStandOuts", () => {
  const broadcast = broadcastLinks("nba");

  it("names every finding's game, keeps each id once and stays within the cap", () => {
    const found = broadcastSlateStandOuts(night, broadcast);
    const matchups = night.map(({ game }) => `${game.away.team.abbr} @ ${game.home.team.abbr}`);
    expect(found.length).toBeGreaterThan(0);
    expect(new Set(found.map((item) => item.id)).size).toBe(found.length);
    for (const tone of ["good", "bad"] as const) expect(found.filter((item) => item.tone === tone).length).toBeLessThanOrEqual(STAND_OUT_LIMIT);
    for (const item of found) expect(matchups.some((label) => item.text.includes(label) || item.subject === label)).toBe(true);
  });

  it("adds the games' featured props, pointing back to a team row the board shows", () => {
    const found = broadcastSlateStandOuts(night, broadcast);
    const props = found.filter((item) => item.id.startsWith("prop:"));
    expect(props.length).toBeGreaterThan(0);
    for (const item of props) expect(item.targets.some((target) => target.startsWith("team:"))).toBe(true);
  });
});
