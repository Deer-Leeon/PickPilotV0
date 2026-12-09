import { beforeAll, describe, expect, it } from "vitest";
import { getGameLines, getGameMatchup, getLeaders, getPlayerResearch, getSlate, getSlateDates, getSlatePlayers } from "@/data/repository";
import { resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { LEADER_WINDOWS } from "@/lib/research/leaders";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { PROP_WINDOWS } from "@/lib/research/propWindows";
import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { STUDIO_LEADERS_DEFAULTS, filterStudioLeaders, rankStudioLeaders } from "@/lib/research/studio/studioLeaders";
import { studioLinks } from "@/lib/routes";
import { leaderStandOuts } from "./leaders";
import { STUDIO_PLAYER_SHOWS, playerMarketStandOuts } from "./playerMarket";
import { slateStandOuts } from "./slate";
import { FIGURE_MAX_LENGTH, MIN_STAND_OUT_SAMPLE, type StandOut } from "./standOut";
import { studioMatchupViews } from "./studio/matchup";

/** Every list Studio's side panel can show, built from the fixtures as its slots build them. */
const lists: { page: string; items: StandOut[] }[] = [];

beforeAll(async () => {
  const links = studioLinks("nba");
  const dates = await getSlateDates("nba");
  const slate = await getSlatePlayers("nba");
  const boards = await Promise.all(slate.map(async ({ game, rosters }) => ({ game, rosters, lines: await getGameLines("nba", game.id) })));
  const rows = (await getLeaders("nba")).filter((row) => row.kind === "player" && row.price !== 0);

  for (const { date } of dates) {
    const night = boards.filter(({ game }) => game.date === date);
    lists.push({ page: `games ${date}`, items: slateStandOuts(night, links) });
    for (const board of night) {
      const view = studioMatchupViews({ ...board, links });
      for (const window of MATCHUP_SAMPLES) {
        for (const stat of EDGE_STATS) lists.push({ page: `matchup ${board.game.id} ${window} ${stat}`, items: view(window, stat) });
      }
    }

    const games = await getSlate("nba", date);
    const matchups = await Promise.all(games.map((game) => getGameMatchup("nba", game.id)));
    for (const game of games) {
      const { playerId } = resolveBroadcastPlayer({ game: game.id }, games, matchups);
      const research = playerId ? await getPlayerResearch("nba", playerId) : null;
      for (const { stat } of research?.props ?? []) {
        for (const window of PROP_WINDOWS) {
          lists.push({ page: `players ${playerId} ${stat} ${window}`, items: playerMarketStandOuts({ research: research!, stat, window }, STUDIO_PLAYER_SHOWS) });
        }
      }
    }

    const board = filterStudioLeaders(rows, { date, gameId: null, market: STUDIO_LEADERS_DEFAULTS.market, gradeA: false });
    for (const window of LEADER_WINDOWS) {
      lists.push({ page: `leaders ${date} ${window}`, items: leaderStandOuts(rankStudioLeaders(board, window), window, links) });
    }
  }
});

const RECORD = /(\d+) of (\d+)( games?)?/g;
const SAMPLE = /^( games?)? (last \d+|this season|last season|head to head)/;

describe("Studio's Stand Outs", () => {
  it("has something to say on every page", () => {
    expect(lists.some(({ page, items }) => page.startsWith("games") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("matchup") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("players") && items.length > 0)).toBe(true);
    expect(lists.some(({ page, items }) => page.startsWith("leaders") && items.length > 0)).toBe(true);
  });

  it("names the sample after every record, and never calls one out on a small sample", () => {
    for (const { page, items } of lists) {
      for (const item of items) {
        for (const match of item.text.matchAll(RECORD)) {
          const after = item.text.slice((match.index ?? 0) + `${match[1]} of ${match[2]}`.length);
          expect(SAMPLE.test(after), `${page}: ${item.text}`).toBe(true);
          expect(Number(match[2]), `${page}: ${item.text}`).toBeGreaterThanOrEqual(MIN_STAND_OUT_SAMPLE);
        }
      }
    }
  });

  it("carries one short figure and points at a spot on the page", () => {
    for (const { page, items } of lists) {
      for (const item of items) {
        expect(item.figure === null || item.figure.length <= FIGURE_MAX_LENGTH, `${page}: ${item.figure}`).toBe(true);
        expect(item.targets.length, `${page}: ${item.id}`).toBeGreaterThan(0);
      }
    }
  });
});
