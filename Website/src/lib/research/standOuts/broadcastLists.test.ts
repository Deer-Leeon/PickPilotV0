import { beforeAll, describe, expect, it } from "vitest";
import { getGameLines, getGameMatchup, getLeaders, getPlayerResearch, getSlate, getSlateDates, getSlatePlayers } from "@/data/repository";
import { broadcastLeaders } from "@/lib/research/broadcast/leaders";
import { resolveBroadcastPlayer } from "@/lib/research/broadcast/broadcastProps";
import { LEADER_WINDOWS } from "@/lib/research/leaders";
import { SAMPLE_WINDOWS } from "@/lib/research/sample";
import { broadcastLinks } from "@/lib/routes";
import { leaderStandOuts } from "./leaders";
import { BROADCAST_PLAYER_SHOWS, playerMarketStandOuts } from "./playerMarket";
import { broadcastSlateStandOuts } from "./slate";
import { FIGURE_MAX_LENGTH, MIN_STAND_OUT_SAMPLE, type StandOut } from "./standOut";
import { studioMatchupViews } from "./studio/matchup";

/** Every list the Broadcast side panel can show, built from the fixtures as its slots build them. */
const lists: { page: string; items: StandOut[] }[] = [];

beforeAll(async () => {
  const links = broadcastLinks("nba");
  const dates = await getSlateDates("nba");
  const slate = await getSlatePlayers("nba");
  const boards = await Promise.all(slate.map(async ({ game, rosters }) => ({ game, rosters, lines: await getGameLines("nba", game.id) })));
  const rows = await getLeaders("nba");

  for (const { date } of dates) {
    const night = boards.filter(({ game }) => game.date === date);
    lists.push({ page: `games ${date}`, items: broadcastSlateStandOuts(night, links) });
    for (const board of night) lists.push({ page: `matchup ${board.game.id}`, items: studioMatchupViews({ ...board, links })("season", "PTS") });

    const games = await getSlate("nba", date);
    const matchups = await Promise.all(games.map((game) => getGameMatchup("nba", game.id)));
    for (const game of games) {
      const { playerId } = resolveBroadcastPlayer({ game: game.id }, games, matchups);
      const research = playerId ? await getPlayerResearch("nba", playerId) : null;
      for (const { stat } of research?.props ?? []) {
        for (const window of SAMPLE_WINDOWS) {
          lists.push({ page: `players ${playerId} ${stat} ${window}`, items: playerMarketStandOuts({ research: research!, stat, window }, BROADCAST_PLAYER_SHOWS) });
        }
      }
    }

    for (const sample of LEADER_WINDOWS) {
      const ranked = broadcastLeaders(rows, { date, gameId: null, needle: "", sample, category: "ALL", unique: false }).map(({ row }) => row);
      lists.push({ page: `leaders ${date} ${sample}`, items: leaderStandOuts(ranked, sample, links) });
    }
  }
});

const RECORD = /(\d+) of (\d+)( games?)?/g;
const SAMPLE = /^( games?)? (last \d+|this season)/;

describe("Broadcast's Stand Outs", () => {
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
