import { beforeAll, describe, expect, it } from "vitest";
import { getGame, getGameLines, getGamePlayers, getPlayerResearch } from "@/data/repository";
import type { Game, GameLines, GameRosters, PlayerResearch } from "@/data/types";
import { classicLinks, studioLinks } from "@/lib/routes";
import { buildFilterContext } from "../context";
import { buildFilterCatalog } from "../filters";
import { STAT_WINDOWS } from "../matchup";
import type { SampleWindow } from "../sample";
import { buildResearchView } from "../view";
import { lineupStandOuts } from "./lineups";
import { playerStandOuts } from "./player";
import type { StandOut } from "./standOut";
import { studioMatchupStandOuts } from "./studio/matchup";
import { STUDIO_PLAYER_SHOWS, playerMarketStandOuts } from "./playerMarket";

/**
 * Where a page exists in both designs, a finding about the same thing reads
 * the same in both: the same tone, subject, figure and text. Only where it
 * links and what it lights may differ, since the pages differ.
 */

let game: Game;
let rosters: GameRosters;
let lines: GameLines;
let tatum: PlayerResearch;

beforeAll(async () => {
  game = (await getGame("nba", "nyk-bos"))!;
  rosters = (await getGamePlayers("nba", "nyk-bos"))!;
  lines = (await getGameLines("nba", "nyk-bos"))!;
  tatum = (await getPlayerResearch("nba", "jayson-tatum"))!;
});

const words = ({ id, tone, subject, figure, text }: StandOut) => ({ id, tone, subject, figure, text });

/** The findings of the given kinds that both lists carry, in words only, and how many each list had. */
function shared(classic: StandOut[], studio: StandOut[], kind: (item: StandOut) => boolean) {
  const left = classic.filter(kind);
  const right = studio.filter(kind);
  const ids = new Set(right.map((item) => item.id));
  const both = left.filter((item) => ids.has(item.id)).map((item) => item.id);
  const pick = (list: StandOut[]) => both.map((id) => words(list.find((item) => item.id === id)!));
  return { classic: pick(left), studio: pick(right), counts: [left.length, right.length], both: both.length };
}

describe("Classic Lineups and Studio Matchup", () => {
  it.each(STAT_WINDOWS)("word the featured props and recent form alike for the %s sample", (window) => {
    const classic = lineupStandOuts(rosters, window, classicLinks("nba"));
    const studio = studioMatchupStandOuts({ game, rosters, lines, window, stat: "PTS", links: studioLinks("nba") });
    const found = shared(classic, studio, (item) => item.id.startsWith("prop:") || item.id.startsWith("form:"));
    expect(found.both).toBeGreaterThan(0);
    expect(found.classic).toEqual(found.studio);
  });
});

describe("the Classic player page and Studio Players", () => {
  const KINDS = new Set(["hit-rate", "grade", "form", "teammate-out", "similar", "rest"]);

  /**
   * Tatum on the second night of a back-to-back, cold of late, and worse in
   * the games the teammate who is out missed. His soft matchup fills the
   * positives, so form and the teammate split are made concerns to fit.
   */
  function busy(): PlayerResearch {
    const out = tatum.teammateOut!;
    const last = tatum.gameLog.length - 5;
    const gameLog = tatum.gameLog.map((entry, index) => ({ ...entry, pts: index >= last || index < 4 ? 14 : 30, teammatesOut: index < 4 ? [out.id] : [] }));
    const similar = tatum.similar.slice(0, 4).map((comp, index) => ({ ...comp, line: 20, actual: index < 3 ? 25 : 15 }));
    return { ...tatum, gameLog, similar, upcoming: { ...tatum.upcoming, restDays: 0 } };
  }

  function classicFor(research: PlayerResearch, sample: SampleWindow) {
    const ctx = buildFilterContext(research);
    const view = buildResearchView(research, { stat: "PTS", sample, filters: [], trend: null }, ctx);
    return playerStandOuts({ research, view, sample, filterCount: 0, catalog: buildFilterCatalog(ctx) });
  }

  it.each(["l5", "l10", "season"] as const)("word the shared findings alike for the %s sample with no filters", (sample) => {
    const research = busy();
    const found = shared(classicFor(research, sample), playerMarketStandOuts({ research, stat: "PTS", window: sample }, STUDIO_PLAYER_SHOWS), (item) => KINDS.has(item.id));
    // Every kind turns up on both pages, so the comparison covers all of them.
    expect(found.both).toBe(KINDS.size);
    expect(found.classic).toEqual(found.studio);
  });
});
